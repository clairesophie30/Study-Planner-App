const DAY_MINUTES = 24 * 60
const EARLIEST_HOUR = 6

// Words that say what kind of meeting it is, not which class it's for.
const COMMON = new Set(['class', 'course', 'lecture', 'lab', 'recitation', 'section', 'with', 'from', 'study'])

// Compares words without endings like the "s" in "Measurements".
function wordsOf(text) {
  const words = text.toLowerCase().match(/[\p{L}\p{N}]+/gu) ?? []
  return new Set(words.filter((word) => word.length >= 4 && !COMMON.has(word)).map((word) => word.replace(/s$/, '')))
}

const isInside = (small, large) => small.size > 0 && [...small].every((word) => large.has(word))

// Matches a calendar event to a class when one name contains all the main words of the other.
export function matchClass(eventName, classes) {
  const event = wordsOf(eventName)
  const match = classes.find(({ name }) => {
    const course = wordsOf(name)
    return isInside(event, course) || isInside(course, event)
  })
  return match?.id ?? null
}

// Removes known class times from the busy times, so a class isn't drawn twice.
export function subtractTimes(busy, known) {
  let left = busy
  for (const [start, end] of known) {
    left = left.flatMap(([from, to]) => {
      if (end <= from || start >= to) return [[from, to]]
      return [[from, start], [end, to]].filter(([a, b]) => b > a)
    })
  }
  return left
}

export function weekDays(start) {
  return Array.from(
    { length: 7 },
    (_, i) => new Date(start.getFullYear(), start.getMonth(), start.getDate() + i),
  )
}

// Cuts a block to one day and returns its clock minutes, or null if it isn't on that day.
export function placeOnDay({ start, end }, day) {
  const dayStart = day.getTime()
  const dayEnd = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime()
  if (end <= dayStart || start >= dayEnd) return null
  const clock = (ms) => {
    const date = new Date(ms)
    return date.getHours() * 60 + date.getMinutes()
  }
  return {
    top: start <= dayStart ? 0 : clock(start),
    bottom: end >= dayEnd ? DAY_MINUTES : clock(end),
  }
}

// The hours worth showing: from just before the first block to just after the last.
export function visibleHours(blocks, days) {
  const places = days.flatMap((day) => blocks.map((block) => placeOnDay(block, day)).filter(Boolean))
  if (places.length === 0) return { first: 9, last: 17 }
  const first = Math.max(EARLIEST_HOUR, Math.floor(Math.min(...places.map(({ top }) => top)) / 60))
  const last = Math.ceil(Math.max(...places.map(({ bottom }) => bottom)) / 60)
  return { first: Math.min(first, 20), last: Math.max(last, Math.min(first, 20) + 4) }
}
