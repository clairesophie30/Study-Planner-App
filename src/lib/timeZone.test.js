import { checkStart, formatWhen, toInputs } from './calendar.js'
import { DEFAULT_HOURS } from './freeTime.js'
import { computerZone, fromWall, isZone, rangesToWall, toWall, weekFromWall, weekToWall, zoneNote } from './timeZone.js'
import { DEFAULT_SETTINGS, buildWeek } from './weekPlan.js'

const EASTERN = 'America/New_York'
const ms = (text) => new Date(text).getTime()

describe('wall time', () => {
  it('shows the clock in the chosen zone, whatever the computer uses', () => {
    const wall = toWall(ms('2027-01-04T14:00:00Z'), EASTERN)
    expect([wall.getDate(), wall.getHours(), wall.getMinutes()]).toEqual([4, 9, 0])
    const late = toWall(ms('2027-01-05T03:30:00Z'), EASTERN)
    expect([late.getDate(), late.getHours(), late.getMinutes()]).toEqual([4, 22, 30])
  })

  it.each([
    [EASTERN, '2027-01-04T14:00:00Z'],
    [EASTERN, '2027-03-14T13:00:00Z'],
    [EASTERN, '2027-11-07T14:00:00Z'],
    ['Asia/Kolkata', '2027-06-01T12:15:00Z'],
    [null, '2027-06-01T12:15:00Z'],
  ])('comes back to the same time in %s at %s', (zone, text) => {
    expect(fromWall(toWall(ms(text), zone), zone).getTime()).toBe(ms(text))
  })

  it('knows real zones from made-up ones', () => {
    expect(isZone(EASTERN)).toBe(true)
    expect(isZone('Moon/Base')).toBe(false)
  })

  it('names the zone only when it differs from the computer', () => {
    expect(zoneNote(null)).toBe('')
    expect(zoneNote(computerZone())).toBe('')
    expect(zoneNote('Pacific/Kiritimati', ms('2027-01-04T14:00:00Z'))).toBe('Line Islands Time')
  })
})

describe('planning in Eastern time', () => {
  // A class from 9 AM to noon Eastern on Monday, January 4.
  const busy = [[ms('2027-01-04T14:00:00Z'), ms('2027-01-04T17:00:00Z')]]
  const week = weekFromWall(
    buildWeek({
      classes: [{ id: 'a', name: 'A', credits: 4, difficulty: 'medium', confidence: 'medium', examDate: null, hours: null }],
      settings: { ...DEFAULT_SETTINGS, runs: 2, timeZone: EASTERN },
      busy: rangesToWall(busy, EASTERN),
      hours: DEFAULT_HOURS,
      now: toWall(ms('2027-01-03T12:00:00Z'), EASTERN),
    }),
    EASTERN,
  )
  const hourIn = (time) =>
    Number(new Date(time).toLocaleString('en-US', { timeZone: EASTERN, hour: 'numeric', hourCycle: 'h23' }))

  it('keeps sessions in Eastern study hours and away from the class', () => {
    expect(week.start).toBe(ms('2027-01-03T05:00:00Z'))
    for (const { start, end } of week.sessions) {
      expect(hourIn(start)).toBeGreaterThanOrEqual(9)
      expect(hourIn(start)).toBeLessThan(21)
      expect(end <= busy[0][0] || start >= busy[0][1] + 3_600_000).toBe(true)
    }
    expect(weekFromWall(weekToWall(week, EASTERN), EASTERN)).toEqual(week)
  })

  it('uses Eastern in the calendar box and labels', () => {
    const inputs = toInputs(ms('2027-01-04T17:30:00Z'), EASTERN)
    expect(inputs).toEqual({ date: '2027-01-04', time: '12:30' })
    const { start } = checkStart(inputs, new Date('2027-01-01T00:00:00Z'), EASTERN)
    expect(start.toISOString()).toBe('2027-01-04T17:30:00.000Z')
    expect(formatWhen(start, EASTERN)).toMatch(/January 4.*12:30/)
  })
})
