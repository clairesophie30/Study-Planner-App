import { isZone } from './timeZone.js'
import { DAYS_AHEAD, checkHours } from './freeTime.js'

const KEY = 'study-planner:busy-times'

// Calendars saved before classes were labeled don't have class times.
const hasValidClassTimes = ({ classTimes = [] }) =>
  Array.isArray(classTimes) &&
  classTimes.every(
    (time) =>
      Array.isArray(time) &&
      Number.isFinite(time[0]) &&
      Number.isFinite(time[1]) &&
      typeof time[2] === 'string',
  )

function isCalendar(saved) {
  return (
    saved?.version === 1 &&
    Number.isFinite(saved.until) &&
    Array.isArray(saved.busy) &&
    saved.busy.every((time) => Array.isArray(time) && time.length === 2 && time.every(Number.isFinite)) &&
    hasValidClassTimes(saved) &&
    (saved.calendarZone == null || isZone(saved.calendarZone)) &&
    (saved.link == null || typeof saved.link === 'string') &&
    typeof saved.hours?.earliest === 'string' &&
    typeof saved.hours.latest === 'string' &&
    checkHours(saved.hours, 0) === ''
  )
}

// Returns null if there is no calendar, it's damaged, or a file no longer covers the coming week.
// A linked calendar is kept, because it's about to be checked again.
export function loadCalendar(now = Date.now()) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    if (!isCalendar(saved)) return null
    return saved.link || saved.until > now + DAYS_AHEAD * 86_400_000 ? saved : null
  } catch {
    return null
  }
}

// Saves times, study hours, which times match a class, and the private link if there is one.
// Event names and places are never stored.
export function saveCalendar({ busy, classTimes = [], until, hours, link = null, checkedAt = null, calendarZone = null }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, busy, classTimes, until, hours, link, checkedAt, calendarZone }))
    return true
  } catch {
    return false
  }
}

export function removeCalendar() {
  try {
    localStorage.removeItem(KEY)
  } catch {
    // Storage is blocked, so nothing was saved.
  }
}
