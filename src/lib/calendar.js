import { timelineItems } from './schedule.js'
import { fromWall, toWall, zoneNote } from './timeZone.js'

const REMINDER_MINUTES = 10

const addMinutes = (date, minutes) => new Date(date.getTime() + minutes * 60_000)
const pad = (number) => String(number).padStart(2, '0')

// Calendar apps read this UTC format, then show the time in the student's own time zone.
const toUtc = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

// Adds the zone, such as EST, when it isn't the one on this computer.
export function formatWhen(date, timeZone) {
  return date.toLocaleString(undefined, {
    timeZone: timeZone ?? undefined,
    timeZoneName: zoneNote(timeZone, date) ? 'short' : undefined,
    weekday: 'long',
    month: 'long',
    day: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  })
}

// Values for the date and time boxes, in the schedule's time zone.
export function toInputs(time, timeZone) {
  const date = toWall(time, timeZone)
  return {
    date: `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`,
    time: `${pad(date.getHours())}:${pad(date.getMinutes())}`,
  }
}

export function nextHour(now = new Date()) {
  const date = new Date(now)
  date.setHours(date.getHours() + 1, 0, 0, 0)
  return date
}

export function checkStart({ date, time }, now = new Date(), timeZone = null) {
  const typed = new Date(`${date}T${time}`)
  if (!date || !time || Number.isNaN(typed.getTime())) {
    return { error: 'Choose a date and a start time.' }
  }
  const start = fromWall(typed, timeZone)
  if (start < now) return { error: 'Choose a time that hasn’t passed yet.' }
  return { start }
}

export function describeEvent(plan, start, timeZone) {
  const [session] = plan.sessions
  const clock = (minutes) =>
    addMinutes(start, minutes).toLocaleTimeString(undefined, {
      timeZone: timeZone ?? undefined,
      hour: 'numeric',
      minute: '2-digit',
    })
  const lines = timelineItems(session).map(
    (item) => `${clock(item.start)}  ${item.task?.title ?? 'Break'} (${item.minutes} min)`,
  )
  // The tasks can run longer than the session, so use whichever is later.
  const last = timelineItems(session).at(-1)
  return {
    title: `Study: ${plan.subject}`,
    notes: `Goal: ${plan.goal}\n\n${lines.join('\n')}`,
    end: addMinutes(start, Math.max(session.minutes, last.start + last.minutes)),
  }
}

export function googleCalendarUrl(plan, start, timeZone) {
  const { title, notes, end } = describeEvent(plan, start, timeZone)
  const params = new URLSearchParams({
    action: 'TEMPLATE',
    text: title,
    dates: `${toUtc(start)}/${toUtc(end)}`,
    details: notes,
  })
  return `https://calendar.google.com/calendar/render?${params}`
}

const escapeText = (text) =>
  text.replace(/\\/g, '\\\\').replace(/[;,]/g, '\\$&').replace(/\r\n|\r|\n/g, '\\n')

// The calendar format allows at most 75 bytes per line. Longer lines continue after a space.
function foldLine(line) {
  const encoder = new TextEncoder()
  const parts = []
  let part = ''
  let bytes = 0
  for (const character of line) {
    const size = encoder.encode(character).length
    if (bytes + size > 75) {
      parts.push(part)
      part = ' '
      bytes = 1
    }
    part += character
    bytes += size
  }
  return [...parts, part].join('\r\n')
}

export function calendarFile(plan, start, eventId, now = new Date(), timeZone = null) {
  const { title, notes, end } = describeEvent(plan, start, timeZone)
  const lines = [
    'BEGIN:VCALENDAR',
    'VERSION:2.0',
    'PRODID:-//Study Planner//EN',
    'CALSCALE:GREGORIAN',
    'METHOD:PUBLISH',
    'BEGIN:VEVENT',
    `UID:${eventId}@study-planner`,
    // A higher number tells calendar apps that a later download replaces an earlier one.
    `SEQUENCE:${Math.floor(now.getTime() / 1000)}`,
    `DTSTAMP:${toUtc(now)}`,
    `DTSTART:${toUtc(start)}`,
    `DTEND:${toUtc(end)}`,
    `SUMMARY:${escapeText(title)}`,
    `DESCRIPTION:${escapeText(notes)}`,
    'BEGIN:VALARM',
    'ACTION:DISPLAY',
    `DESCRIPTION:${escapeText(title)}`,
    `TRIGGER:-PT${REMINDER_MINUTES}M`,
    'END:VALARM',
    'END:VEVENT',
    'END:VCALENDAR',
  ]
  return `${lines.map(foldLine).join('\r\n')}\r\n`
}

export function calendarFileName(subject) {
  const name = subject.toLowerCase().replace(/[^a-z0-9]+/g, '-').replace(/^-|-$/g, '')
  return `study-${name || 'session'}.ics`
}

export function downloadFile(name, text) {
  const url = URL.createObjectURL(new Blob([text], { type: 'text/calendar;charset=utf-8' }))
  const link = document.createElement('a')
  link.href = url
  link.download = name
  link.click()
  // Give the browser time to start the download before the link is removed.
  setTimeout(() => URL.revokeObjectURL(url), 10_000)
}
