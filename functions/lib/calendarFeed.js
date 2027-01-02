const MAX_BYTES = 10 * 1024 * 1024
const TIMEOUT_MS = 20_000
export const CALENDAR_LIMITS = { name: 'calendarUsage', visitorLimit: 150, totalLimit: 2000 }

// Only Google Calendar's own iCal addresses are allowed, so this can't be used to fetch other sites.
export function checkCalendarUrl(text) {
  if (typeof text !== 'string' || text.length > 500) return null
  let url
  try {
    url = new URL(text.trim())
  } catch {
    return null
  }
  const allowed =
    url.protocol === 'https:' &&
    url.host === 'calendar.google.com' &&
    !url.username &&
    !url.password &&
    /^\/calendar\/ical\/[^/]+\/(private-[a-z0-9]+|public)\/basic\.ics$/i.test(url.pathname)
  return allowed ? `https://calendar.google.com${url.pathname}` : null
}

export class CalendarError extends Error {
  constructor(message, status) {
    super(message)
    this.status = status
  }
}

export async function fetchCalendar(url, fetchImpl = fetch) {
  const response = await fetchImpl(url, {
    redirect: 'error',
    signal: AbortSignal.timeout(TIMEOUT_MS),
  })
  if ([401, 403, 404, 410].includes(response.status)) {
    throw new CalendarError('Google says this link doesn’t work. Copy a new one from Google Calendar.', 422)
  }
  if (!response.ok) throw new Error(`Google Calendar returned status ${response.status}`)

  const chunks = []
  let size = 0
  for await (const chunk of response.body) {
    size += chunk.length
    if (size > MAX_BYTES) throw new CalendarError('That calendar is over 10 MB, which is too big to read.', 422)
    chunks.push(chunk)
  }
  return Buffer.concat(chunks).toString('utf8')
}

// The link and the calendar are never logged or saved. Errors log only a short reason.
export function createCalendarHandler({ reserve, readCalendar, logError }) {
  return async function handler(req, res) {
    res.set('Cache-Control', 'no-store')
    if (req.method !== 'POST') {
      res.set('Allow', 'POST')
      return res.status(405).json({ error: 'Use POST to read a calendar.' })
    }
    if (!req.is('application/json')) {
      return res.status(415).json({ error: 'Send the calendar link as JSON.' })
    }
    const url = checkCalendarUrl(req.body?.url)
    if (!url) {
      return res.status(400).json({
        error: 'That isn’t a Google Calendar iCal link. It should end in “basic.ics”.',
      })
    }
    try {
      const ip = req.get('x-forwarded-for')?.split(',')[0].trim() || req.ip || 'unknown'
      if (await reserve(ip)) {
        return res.status(429).json({ error: 'Your calendar was checked too many times today. Try again tomorrow.' })
      }
      return res.status(200).json({ calendar: await readCalendar(url) })
    } catch (error) {
      if (error instanceof CalendarError) return res.status(error.status).json({ error: error.message })
      logError(error)
      return res.status(502).json({ error: 'Couldn’t reach Google Calendar. Try again in a few minutes.' })
    }
  }
}
