// @vitest-environment node
import { createCalendarHandler, checkCalendarUrl, fetchCalendar } from '../lib/calendarFeed.js'

const LINK = 'https://calendar.google.com/calendar/ical/me%40example.com/private-abc123/basic.ics'

describe('checkCalendarUrl', () => {
  it('accepts Google iCal links and drops anything after them', () => {
    expect(checkCalendarUrl(` ${LINK} `)).toBe(LINK)
    expect(checkCalendarUrl(`${LINK}?x=1#y`)).toBe(LINK)
  })

  it.each([
    'http://calendar.google.com/calendar/ical/a/private-abc/basic.ics',
    'https://evil.example/calendar/ical/a/private-abc/basic.ics',
    'https://calendar.google.com.evil.example/calendar/ical/a/private-abc/basic.ics',
    'https://calendar.google.com@evil.example/calendar/ical/a/private-abc/basic.ics',
    'https://calendar.google.com:8080/calendar/ical/a/private-abc/basic.ics',
    'https://calendar.google.com/calendar/ical/../../other/private-abc/basic.ics',
    'https://calendar.google.com/calendar/u/0/r',
    'http://169.254.169.254/',
    'not a link',
    null,
  ])('rejects %s', (link) => {
    expect(checkCalendarUrl(link)).toBeNull()
  })
})

describe('fetchCalendar', () => {
  const reply = (status, chunks = []) => async () => ({ ok: status === 200, status, body: chunks })

  it('returns the calendar and refuses redirects', async () => {
    const fetchImpl = vi.fn(reply(200, [Buffer.from('BEGIN:'), Buffer.from('VCALENDAR')]))
    expect(await fetchCalendar(LINK, fetchImpl)).toBe('BEGIN:VCALENDAR')
    expect(fetchImpl.mock.calls[0][1].redirect).toBe('error')
  })

  it('explains a link that was reset, and stops huge calendars', async () => {
    await expect(fetchCalendar(LINK, reply(404))).rejects.toThrow(/doesn’t work/)
    const big = Array.from({ length: 11 }, () => Buffer.alloc(1024 * 1024))
    await expect(fetchCalendar(LINK, reply(200, big))).rejects.toThrow(/10 MB/)
  })
})

describe('calendar function', () => {
  async function send({ body = { url: LINK }, method = 'POST', json = true, ...deps } = {}) {
    const all = {
      reserve: vi.fn().mockResolvedValue(null),
      readCalendar: vi.fn().mockResolvedValue('BEGIN:VCALENDAR'),
      logError: vi.fn(),
      ...deps,
    }
    const res = {
      set() { return this },
      status(code) { this.code = code; return this },
      json(data) { this.data = data; return this },
    }
    await createCalendarHandler(all)({ method, body, ip: '1.1.1.1', is: () => json, get: () => undefined }, res)
    return { res, ...all }
  }

  it('returns the calendar', async () => {
    expect((await send()).res).toMatchObject({ code: 200, data: { calendar: 'BEGIN:VCALENDAR' } })
  })

  it.each([
    [{ method: 'GET' }, 405],
    [{ json: false }, 415],
    [{ body: { url: 'https://example.com' } }, 400],
    [{ body: null }, 400],
    [{ reserve: async () => 'visitor' }, 429],
  ])('stops %o before fetching', async (change, code) => {
    const { res, readCalendar } = await send(change)
    expect(res.code).toBe(code)
    expect(readCalendar).not.toHaveBeenCalled()
  })

  it('never repeats the link when something fails', async () => {
    const { res, logError } = await send({
      readCalendar: async () => { throw new TypeError(`failed: ${LINK}`) },
    })
    expect(res.code).toBe(502)
    expect(JSON.stringify(res.data)).not.toContain('private-')
    expect(logError).toHaveBeenCalled()
  })
})
