import { DAYS_AHEAD, checkHours } from './freeTime.js'

const KEY = 'study-planner:busy-times'

function isCalendar(saved) {
  return (
    saved?.version === 1 &&
    Number.isFinite(saved.until) &&
    Array.isArray(saved.busy) &&
    saved.busy.every((time) => Array.isArray(time) && time.length === 2 && time.every(Number.isFinite)) &&
    typeof saved.hours?.earliest === 'string' &&
    typeof saved.hours.latest === 'string' &&
    checkHours(saved.hours, 0) === ''
  )
}

// Returns null if there is no calendar, it's damaged, or it no longer covers the coming week.
export function loadCalendar(now = Date.now()) {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    return isCalendar(saved) && saved.until > now + DAYS_AHEAD * 86_400_000 ? saved : null
  } catch {
    return null
  }
}

// Saves busy times and study hours only. Event names and places are never stored.
export function saveCalendar({ busy, until, hours }) {
  try {
    localStorage.setItem(KEY, JSON.stringify({ version: 1, busy, until, hours }))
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
