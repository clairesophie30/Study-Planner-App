// @vitest-environment node
import { strToU8, zipSync } from 'fflate'
import { mergeTimes, readCalendar } from './readCalendar.js'

// Made-up classes, seen from a Monday morning.
const now = new Date('2027-01-04T13:00:00Z')
const ZONE = `BEGIN:VTIMEZONE
TZID:America/New_York
BEGIN:STANDARD
DTSTART:19701101T020000
TZOFFSETFROM:-0400
TZOFFSETTO:-0500
RRULE:FREQ=YEARLY;BYMONTH=11;BYDAY=1SU
END:STANDARD
BEGIN:DAYLIGHT
DTSTART:19700308T020000
TZOFFSETFROM:-0500
TZOFFSETTO:-0400
RRULE:FREQ=YEARLY;BYMONTH=3;BYDAY=2SU
END:DAYLIGHT
END:VTIMEZONE`
const event = (lines) => `BEGIN:VEVENT\nDTSTAMP:20260101T000000Z\nSUMMARY:Secret class name\n${lines}\nEND:VEVENT`
const wrap = (...parts) =>
  ['BEGIN:VCALENDAR', 'VERSION:2.0', 'X-WR-CALNAME:me@example.com', ...parts, 'END:VCALENDAR']
    .join('\n')
    .replace(/\n/g, '\r\n')
const read = (...parts) => readCalendar(new Blob([wrap(...parts)]), now)
const starts = ({ busy }) => busy.map(([start]) => new Date(start).toISOString())

const CLASS = `UID:a
DTSTART;TZID=America/New_York:20270104T100000
DTEND;TZID=America/New_York:20270104T113000`

describe('readCalendar', () => {
  it('reads repeating classes and skips canceled days', async () => {
    const result = await read(
      ZONE,
      event(`${CLASS}\nRRULE:FREQ=WEEKLY;BYDAY=MO,WE;COUNT=4\nEXDATE;TZID=America/New_York:20270106T100000`),
    )
    expect(starts(result)).toEqual([
      '2027-01-04T15:00:00.000Z',
      '2027-01-11T15:00:00.000Z',
      '2027-01-13T15:00:00.000Z',
    ])
    expect(result.busy[0][1] - result.busy[0][0]).toBe(90 * 60_000)
    expect(JSON.stringify(result)).not.toContain('Secret')
  })

  it('uses the new time when one class day was moved or canceled', async () => {
    const change = (day, time, extra = '') =>
      event(`UID:a\nRECURRENCE-ID;TZID=America/New_York:${day}T100000
DTSTART;TZID=America/New_York:${day}T${time}0000\nDTEND;TZID=America/New_York:${day}T${time}3000${extra}`)
    const result = await read(
      ZONE,
      event(`${CLASS}\nRRULE:FREQ=WEEKLY;COUNT=3`),
      change('20270111', '15'),
      change('20270118', '10', '\nSTATUS:CANCELLED'),
    )
    expect(starts(result)).toEqual(['2027-01-04T15:00:00.000Z', '2027-01-11T20:00:00.000Z'])
  })

  it('keeps the class time when the clocks change', async () => {
    const result = await read(ZONE, event(`${CLASS}\nRRULE:FREQ=WEEKLY;UNTIL=20270316T000000Z`))
    expect(starts(result).at(-2)).toBe('2027-03-08T15:00:00.000Z')
    expect(starts(result).at(-1)).toBe('2027-03-15T14:00:00.000Z')
  })

  it('understands a time zone that the file names but does not describe', async () => {
    expect(starts(await read(event(CLASS)))).toEqual(['2027-01-04T15:00:00.000Z'])
  })

  it('ignores free, declined, past, and ordinary all-day events', async () => {
    const at = 'DTSTART:20270105T150000Z\nDTEND:20270105T160000Z'
    const day = 'DTSTART;VALUE=DATE:20270105\nDTEND;VALUE=DATE:20270106'
    const result = await read(
      event(`UID:1\n${at}\nTRANSP:TRANSPARENT`),
      event(`UID:2\n${at}\nATTENDEE;PARTSTAT=DECLINED:mailto:me@example.com`),
      event('UID:3\nDTSTART:20261201T150000Z\nDTEND:20261201T160000Z'),
      event(`UID:4\n${day}`),
    )
    expect(result.busy).toEqual([])
    expect((await read(event(`UID:5\n${day}\nTRANSP:OPAQUE`))).busy).toHaveLength(1)
  })

  it('stops at 16 weeks for classes that never end', async () => {
    const result = await read(ZONE, event(`${CLASS}\nRRULE:FREQ=DAILY`))
    expect(result.busy).toHaveLength(112)
  })

  it('reads every calendar in a Google zip', async () => {
    const zip = zipSync({
      'classes.ics': strToU8(wrap(event('UID:1\nDTSTART:20270105T150000Z\nDTEND:20270105T160000Z'))),
      'work.ics': strToU8(wrap(event('UID:1\nDTSTART:20270106T150000Z\nDTEND:20270106T160000Z'))),
      'notes.txt': strToU8('ignore me'),
    })
    expect((await readCalendar(new Blob([zip]), now)).busy).toHaveLength(2)
  })

  it.each([['text', 'hello'], ['an empty file', ''], ['a zip without calendars', zipSync({ 'a.txt': strToU8('a') })]])(
    'explains when the file is %s',
    async (_name, data) => {
      await expect(readCalendar(new Blob([data]), now)).rejects.toThrow(/isn’t a calendar/)
    },
  )

  it('marks events that match a class without keeping any names', async () => {
    const at = (day) => `DTSTART:202701${day}T150000Z\nDTEND:202701${day}T160000Z`
    const named = (uid, name, day) => event(`UID:${uid}\n${at(day)}`).replace('Secret class name', name)
    const result = await readCalendar(
      new Blob([wrap(named('1', 'Measurements and Analysis', '05'), named('2', 'Doctor visit', '06'))]),
      now,
      [{ id: 'm', name: 'Measurement and Analysis with Thermal Science' }],
    )
    expect(result.busy).toHaveLength(2)
    expect(result.classTimes.map(([, , id]) => id)).toEqual(['m'])
    expect(JSON.stringify(result)).not.toMatch(/Doctor|Analysis/)
  })

  it('joins times that overlap or touch', () => {
    expect(mergeTimes([[5, 8], [1, 3], [3, 4], [6, 7]])).toEqual([[1, 4], [5, 8]])
  })
})
