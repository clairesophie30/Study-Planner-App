const MINUTE = 60_000
const ROUND_TO = 15 * MINUTE
export const DAYS_AHEAD = 7
export const DEFAULT_HOURS = { earliest: '09:00', latest: '21:00', gap: 15 }

const atTime = (day, time) => {
  const [hours, minutes] = time.split(':').map(Number)
  return new Date(day.getFullYear(), day.getMonth(), day.getDate(), hours, minutes).getTime()
}

export const hasPassed = (ms) => ms < Date.now()

export function nextDays(now, hours) {
  return Array.from({ length: DAYS_AHEAD }, (_, i) => {
    const day = new Date(now.getFullYear(), now.getMonth(), now.getDate() + i)
    return { day, open: atTime(day, hours.earliest), close: atTime(day, hours.latest) }
  })
}

export function checkHours({ earliest, latest, gap }, sessionMinutes) {
  if (!earliest || !latest) return 'Choose the earliest and latest times you’d study.'
  const today = new Date(2027, 0, 4)
  const room = (atTime(today, latest) - atTime(today, earliest)) / MINUTE
  if (room <= 0) return 'The latest time must be after the earliest time.'
  if (room < sessionMinutes) return `Leave at least ${sessionMinutes} minutes between the two times.`
  if (!Number.isInteger(gap) || gap < 0 || gap > 120) return 'Choose a gap from 0 to 120 minutes.'
  return ''
}

const REASONS = {
  between: 'Between two events',
  after: 'After your last event',
  before: 'Before your first event',
  open: 'Nothing else planned this day',
}
const PREFERENCE = ['between', 'after', 'open', 'before']

// Lists every open time in the next 7 days. busy must be sorted and not overlap.
export function findOpenTimes({ busy, minutes, hours, now = new Date() }) {
  const length = minutes * MINUTE
  const gap = hours.gap * MINUTE
  const options = []

  for (const { day, open, close } of nextDays(now, hours)) {
    const today = busy.filter(([start, end]) => end > open && start < close)
    const edges = [[-Infinity, -Infinity], ...today, [Infinity, Infinity]]
    for (let i = 0; i < edges.length - 1; i += 1) {
      const freeFrom = Math.max(open, now.getTime(), edges[i][1] + gap)
      const freeTo = Math.min(close, edges[i + 1][0] - gap)
      const hasBefore = i > 0
      const hasAfter = i < edges.length - 2
      const kind = hasBefore && hasAfter ? 'between' : hasBefore ? 'after' : hasAfter ? 'before' : 'open'
      // Long gaps offer a new choice each hour, or each session length if that's longer.
      const step = Math.max(60 * MINUTE, Math.ceil(length / ROUND_TO) * ROUND_TO)
      for (
        let start = Math.ceil(freeFrom / ROUND_TO) * ROUND_TO;
        start + length <= freeTo;
        start += step
      ) {
        options.push({ start, end: start + length, day: day.getTime(), kind, reason: REASONS[kind] })
      }
    }
  }
  return options
}

// Puts one good time from each of the first three open days first, then the rest in order.
export function rankTimes(options) {
  const best = new Map()
  for (const option of options) {
    const current = best.get(option.day)
    if (!current || PREFERENCE.indexOf(option.kind) < PREFERENCE.indexOf(current.kind)) {
      best.set(option.day, option)
    }
  }
  const top = [...best.values()].slice(0, 3)
  return [...top, ...options.filter((option) => !top.includes(option))]
}
