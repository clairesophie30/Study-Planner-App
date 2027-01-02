import { matchClass } from './calendarBlocks.js'
import { isZone } from './timeZone.js'

// Turns a calendar file into busy times. Event names never leave this file. An event that matches
// one of the student's classes is marked with that class's ID.
const MAX_FILE_BYTES = 10 * 1024 * 1024
const MAX_UNZIPPED_BYTES = 30 * 1024 * 1024
const MAX_REPEATS = 20_000
export const WEEKS_AHEAD = 16

const NOT_A_CALENDAR = 'That file isn’t a calendar. Choose an .ics file, or the .zip from Google Calendar.'

// The time in a named zone can be found by asking the browser how far that zone is from UTC.
function fromZone(time, timeZone) {
  const wanted = Date.UTC(time.year, time.month - 1, time.day, time.hour, time.minute)
  const format = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hourCycle: 'h23',
    year: 'numeric',
    month: 'numeric',
    day: 'numeric',
    hour: 'numeric',
    minute: 'numeric',
  })
  const shownAs = (ms) => {
    const part = Object.fromEntries(format.formatToParts(ms).map(({ type, value }) => [type, +value]))
    return Date.UTC(part.year, part.month - 1, part.day, part.hour, part.minute)
  }
  const guess = wanted - (shownAs(wanted) - wanted)
  return guess - (shownAs(guess) - wanted)
}

function toMs(time, zoneName) {
  if (!time.isDate && zoneName && time.zone?.tzid === 'floating') {
    try {
      return fromZone(time, zoneName)
    } catch {
      // Not a zone the browser knows. Treat it as local time.
    }
  }
  return time.toJSDate().getTime()
}

function isBusy(event, owner) {
  const text = (name) => String(event.component.getFirstPropertyValue(name) ?? '').toUpperCase()
  if (text('status') === 'CANCELLED' || text('transp') === 'TRANSPARENT') return false
  // All-day events like birthdays only count if the calendar says they are busy.
  if (event.startDate.isDate && text('transp') !== 'OPAQUE') return false
  return !event.attendees.some(
    (person) =>
      person.getParameter('partstat') === 'DECLINED' &&
      String(person.getFirstValue()).toLowerCase() === `mailto:${owner}`,
  )
}

function readEvents(ICAL, text, from, until, classes) {
  const calendar = new ICAL.Component(ICAL.parse(text))
  if (calendar.name !== 'vcalendar') throw new Error(NOT_A_CALENDAR)
  const owner = String(calendar.getFirstPropertyValue('x-wr-calname') ?? '').toLowerCase()

  // One repeating event can come with separate entries for days that were changed.
  const groups = new Map()
  for (const component of calendar.getAllSubcomponents('vevent')) {
    if (!component.hasProperty('dtstart')) continue
    const uid = component.getFirstPropertyValue('uid') ?? groups.size
    const group = groups.get(uid) ?? { main: null, changes: [] }
    if (component.hasProperty('recurrence-id')) group.changes.push(component)
    else group.main = component
    groups.set(uid, group)
  }

  const found = []
  function add(event, startTime, endTime) {
    if (!isBusy(event, owner)) return
    const zone = event.component.getFirstProperty('dtstart').getParameter('tzid')
    const start = toMs(startTime, zone)
    const end = toMs(endTime, zone)
    if (end > start && end > from && start < until) {
      found.push({ start, end, classId: matchClass(event.summary ?? '', classes) })
    }
  }

  for (const { main, changes } of groups.values()) {
    if (!main) {
      for (const component of changes) {
        const event = new ICAL.Event(component)
        add(event, event.startDate, event.endDate)
      }
      continue
    }
    const event = new ICAL.Event(main, { exceptions: changes })
    if (!event.isRecurring()) {
      add(event, event.startDate, event.endDate)
      continue
    }
    const repeats = event.iterator()
    for (let i = 0; i < MAX_REPEATS; i += 1) {
      const next = repeats.next()
      if (!next || next.toJSDate().getTime() > until + 86_400_000) break
      const { item, startDate, endDate } = event.getOccurrenceDetails(next)
      add(item, startDate, endDate)
    }
  }
  return found
}

export function mergeTimes(times) {
  const merged = []
  for (const [start, end] of [...times].sort((a, b) => a[0] - b[0])) {
    const last = merged.at(-1)
    if (last && start <= last[1]) last[1] = Math.max(last[1], end)
    else merged.push([start, end])
  }
  return merged
}

async function readTexts(file) {
  const bytes = new Uint8Array(await file.arrayBuffer())
  const isZip = bytes[0] === 0x50 && bytes[1] === 0x4b
  if (!isZip) return [new TextDecoder().decode(bytes)]

  const { unzipSync } = await import('fflate')
  let total = 0
  const files = unzipSync(bytes, {
    filter: ({ name, originalSize }) => {
      if (!name.toLowerCase().endsWith('.ics')) return false
      total += originalSize
      if (total > MAX_UNZIPPED_BYTES) throw new Error('too big')
      return true
    },
  })
  return Object.values(files).map((data) => new TextDecoder().decode(data))
}

// Google and Apple note which time zone a calendar is set to.
function findZone(text) {
  const zone = text.match(/^X-WR-TIMEZONE:(.+)$/m)?.[1].trim()
  return zone && isZone(zone) ? zone : null
}

function readTextsInto(ICAL, texts, now, classes) {
  const from = now.getTime()
  const until = from + WEEKS_AHEAD * 7 * 86_400_000
  const events = texts.flatMap((text) => readEvents(ICAL, text, from, until, classes))
  return {
    busy: mergeTimes(events.map(({ start, end }) => [start, end])),
    classTimes: events
      .filter(({ classId }) => classId)
      .map(({ start, end, classId }) => [start, end, classId]),
    until,
    calendarZone: findZone(texts[0]),
  }
}

export async function readCalendar(file, now = new Date(), classes = []) {
  if (file.size > MAX_FILE_BYTES) {
    throw new Error('That file is over 10 MB. Export only your class calendar and try again.')
  }
  const { default: ICAL } = await import('ical.js')
  try {
    const texts = await readTexts(file)
    if (texts.length === 0) throw new Error(NOT_A_CALENDAR)
    return readTextsInto(ICAL, texts, now, classes)
  } catch (error) {
    throw new Error(NOT_A_CALENDAR, { cause: error })
  }
}

const OFFLINE = 'Couldn’t check your calendar. Check your connection and try again.'

// Reads a private Google Calendar link through this app's server.
export async function readCalendarLink(url, { classes = [], now = new Date(), signal } = {}) {
  let response
  let body
  try {
    response = await fetch('/api/calendar', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ url }),
      signal,
    })
    body = await response.json()
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error(OFFLINE, { cause: error })
  }
  if (!response.ok) throw new Error(body.error ?? OFFLINE)
  const { default: ICAL } = await import('ical.js')
  try {
    return readTextsInto(ICAL, [body.calendar], now, classes)
  } catch (error) {
    throw new Error('Google sent something this app can’t read. Try again later.', { cause: error })
  }
}
