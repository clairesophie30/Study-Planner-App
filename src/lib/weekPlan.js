import { daysToExam, weeklyHours } from './classes.js'
import { nextDays } from './freeTime.js'
import { isStarted } from './sessions.js'
import { dueThisWeek } from './syllabus.js'

const MINUTE = 60_000
const HOUR = 60 * MINUTE
const ROUND_TO = 15 * MINUTE
const REST = 15 * MINUTE
const LONG_EVENT = 2 * HOUR
const LONG_EVENT_REST = HOUR
const MAX_PER_CLASS_PER_DAY = 2

export const SESSION_LENGTHS = [45, 60, 90]
export const RUN_LENGTHS = [30, 45, 60, 75, 90]
// Limits go from Sunday to Saturday. "auto" follows how full the day is, and 0 is a day off.
export const DEFAULT_SETTINGS = {
  sessionMinutes: 60,
  dayLimits: ['auto', 'auto', 'auto', 'auto', 'auto', 'auto', 0],
  runs: 0,
  runMinutes: 60,
  // null follows the computer's clock.
  timeZone: null,
}

const roundUp = (ms) => Math.ceil(ms / ROUND_TO) * ROUND_TO
const daysFrom = (day, ms) =>
  Math.round((new Date(ms).setHours(12, 0, 0, 0) - new Date(day).setHours(12, 0, 0, 0)) / (24 * HOUR))
const sum = (numbers) => numbers.reduce((total, number) => total + number, 0)

// Hours of events on one day, including events outside study hours.
function busyHours(busy, day) {
  const from = day.getTime()
  const to = new Date(day.getFullYear(), day.getMonth(), day.getDate() + 1).getTime()
  return sum(busy.map(([start, end]) => Math.max(0, Math.min(end, to) - Math.max(start, from)))) / HOUR
}

export function limitFor(day, settings, busy) {
  const limit = settings.dayLimits[day.getDay()]
  if (limit !== 'auto') return limit
  const hours = busyHours(busy, day)
  if (hours >= 6) return 1
  return hours >= 3.5 ? 2 : 3
}

// Open stretches of a day. after(event) says how long to wait once that event ends.
function openStretches(busy, from, to, before, after) {
  const stretches = []
  let cursor = from
  for (const event of busy) {
    const [start, end] = event
    if (end + after(event) <= cursor) continue
    if (start - before >= to) break
    if (start - before > cursor) stretches.push([cursor, Math.min(start - before, to)])
    cursor = Math.max(cursor, end + after(event))
  }
  if (cursor < to) stretches.push([cursor, to])
  return stretches
}

function choose(items, count) {
  if (count === 0) return [[]]
  return items.flatMap((item, i) => choose(items.slice(i + 1), count - 1).map((rest) => [item, ...rest]))
}

// Picks run days that are as far apart as possible, then the least busy ones.
function placeRuns(days, busy, { runs, runMinutes }, gap) {
  const options = days.flatMap(({ open, close, limit, day }, index) => {
    if (limit === 0) return []
    const length = runMinutes * MINUTE
    const stretch = openStretches(busy, open, close, gap, () => gap).find(
      ([from, to]) => roundUp(from) + length <= to,
    )
    if (!stretch) return []
    const start = roundUp(stretch[0])
    return [{ index, load: busyHours(busy, day), run: [start, start + length] }]
  })

  let best = { picks: [], spacing: -1, load: Infinity }
  for (const picks of choose(options, Math.min(runs, options.length))) {
    // Weeks repeat, so the space from the last run to the first one next week counts too.
    const spacing = Math.min(
      ...picks.map((pick, i) =>
        i + 1 < picks.length ? picks[i + 1].index - pick.index : picks[0].index + 7 - pick.index,
      ),
    )
    const load = sum(picks.map((pick) => pick.load))
    if (spacing > best.spacing || (spacing === best.spacing && load < best.load)) {
      best = { picks, spacing, load }
    }
  }
  return best.picks.map(({ run }) => run)
}

// Cuts every class by the same share when the week is too short, and keeps at least one session each.
export function shareSessions(wanted, room) {
  const total = sum(wanted)
  if (total <= room) return [...wanted]
  const ideal = wanted.map((count) => (count * room) / total)
  const result = ideal.map(Math.floor)
  if (room >= wanted.filter(Boolean).length) {
    wanted.forEach((count, i) => {
      if (count > 0 && result[i] === 0) result[i] = 1
    })
  }
  while (sum(result) !== room) {
    const direction = Math.sign(room - sum(result))
    let pick = -1
    result.forEach((count, i) => {
      if (direction < 0 && count <= 1) return
      const gap = direction * (ideal[i] - count)
      if (pick === -1 || gap > direction * (ideal[pick] - result[pick])) pick = i
    })
    result[pick] += direction
  }
  return result
}

// kept holds sessions the student already started. They stay put, and the rest is planned around them.
export function buildWeek({ classes, settings, busy, hours, now = new Date(), kept = [] }) {
  const gap = hours.gap * MINUTE
  const length = settings.sessionMinutes * MINUTE
  const days = nextDays(now, hours).map((entry) => ({
    ...entry,
    open: Math.max(entry.open, now.getTime()),
    limit: limitFor(entry.day, settings, busy),
  }))

  const keptTimes = kept.map(({ start, end }) => [start, end])
  const blocked = [...busy, ...keptTimes].sort((a, b) => a[0] - b[0])
  const keptOn = days.map(({ day }) =>
    kept.filter(({ start }) => new Date(start).toDateString() === day.toDateString()),
  )

  const runs = placeRuns(days, blocked, settings, gap)
  const taken = [...blocked, ...runs].sort((a, b) => a[0] - b[0])
  const isPlanned = new Set([...runs, ...keptTimes])
  const restAfter = (event) =>
    !isPlanned.has(event) && event[1] - event[0] >= LONG_EVENT ? Math.max(gap, LONG_EVENT_REST) : gap

  const slots = days.flatMap(({ open, close, limit }, dayIndex) => {
    const used = sum(keptOn[dayIndex].map(({ start, end }) => end - start))
    const room = Math.max(0, Math.floor((limit * HOUR - used) / length))
    const found = []
    for (const [from, to] of openStretches(taken, open, close, gap, restAfter)) {
      let start = roundUp(from)
      while (found.length < room && start + length <= to) {
        found.push({ start, dayIndex, order: keptOn[dayIndex].length + found.length })
        start = roundUp(start + length + REST)
      }
    }
    return found
  })
  // Fill each day's first opening before adding second ones, so studying is spread out.
  slots.sort((a, b) => a.order - b.order || a.dayIndex - b.dayIndex)

  const wanted = classes.map((course) => {
    const total = Math.max(1, Math.round((weeklyHours(course, now) * 60) / settings.sessionMinutes))
    return Math.max(0, total - kept.filter(({ classId }) => classId === course.id).length)
  })
  const left = shareSessions(wanted, slots.length)
  const target = [...left]
  const examIn = classes.map((course) => daysToExam(course, now))
  const dueIn = classes.map((course) => dueThisWeek(course, now))
  const urgency = classes.map(
    (course, i) =>
      (course.difficulty === 'hard' ? 0.02 : 0) +
      (examIn[i] !== null && examIn[i] >= 0 && examIn[i] <= 14 ? 0.03 : 0),
  )

  const sessions = []
  for (const { start, dayIndex } of slots) {
    const today = sessions.filter((session) => session.dayIndex === dayIndex)
    let pick = -1
    let best = -Infinity
    classes.forEach((course, i) => {
      const count = [...today, ...keptOn[dayIndex]].filter(
        (session) => session.classId === course.id,
      ).length
      if (left[i] === 0 || count >= MAX_PER_CLASS_PER_DAY) return
      const beforeExam = examIn[i] !== null && examIn[i] < 7 && dayIndex < examIn[i]
      // Something is due soon and this class has no session before it yet.
      const nextDue = dueIn[i].find((due) => dayIndex < Math.max(due, 1))
      const ready = [...sessions, ...kept].some(
        ({ classId, start: other }) =>
          classId === course.id && daysFrom(days[0].day, other) < Math.max(nextDue, 1),
      )
      const beforeDue = nextDue !== undefined && !ready
      const score = left[i] / target[i] + urgency[i] - count + (beforeExam ? 0.5 : 0) + (beforeDue ? 1 : 0)
      if (score > best) {
        best = score
        pick = i
      }
    })
    if (pick === -1) continue
    left[pick] -= 1
    sessions.push({ classId: classes[pick].id, start, end: start + length, dayIndex })
  }
  const usedIds = new Set(kept.map(({ id }) => id))
  let number = 0
  const nextId = () => {
    do number += 1
    while (usedIds.has(`session-${number}`))
    return `session-${number}`
  }
  sessions.sort((a, b) => a.start - b.start)

  return {
    start: days[0].day.getTime(),
    sessions: [
      ...kept,
      ...sessions.map(({ classId, start, end }) => ({ id: nextId(), classId, start, end })),
    ].sort((a, b) => a.start - b.start),
    runs,
    runsWanted: settings.runs,
    hoursWanted: sum(classes.map((course) => weeklyHours(course, now))),
  }
}

const overlaps = ([start, end], [from, to]) => start < to && end > from

// Moves only the sessions and runs that now clash with the calendar, to the closest opening.
// Returns the new week and what moved. "to" is null when there was no other opening.
export function adjustWeek({ week, settings, busy, hours, now = new Date() }) {
  const clashes = ({ start, end, done }) =>
    !done &&
    start > now.getTime() && busy.some((event) => overlaps([start, end], event))
  const asItem = ([start, end]) => ({ start, end, isRun: true })
  const everything = [...week.sessions, ...week.runs.map(asItem)].sort((a, b) => a.start - b.start)
  const moving = everything.filter(clashes)
  if (moving.length === 0) return { week, moved: [] }

  const gap = hours.gap * MINUTE
  const kept = everything.filter((item) => !clashes(item))
  const days = nextDays(new Date(week.start), hours)
  const moved = []

  for (const item of moving) {
    const length = item.end - item.start
    const planned = kept.map(({ start, end }) => [start, end])
    const isPlanned = new Set(planned)
    const taken = [...busy, ...planned].sort((a, b) => a[0] - b[0])
    const restAfter = (event) =>
      !isPlanned.has(event) && event[1] - event[0] >= LONG_EVENT ? Math.max(gap, LONG_EVENT_REST) : gap

    const options = days.flatMap(({ day, open, close }) => {
      const limit = limitFor(day, settings, busy)
      const today = kept.filter(({ start }) => new Date(start).toDateString() === day.toDateString())
      const studied = sum(today.filter((other) => !other.isRun).map(({ start, end }) => end - start))
      const sameClass = today.filter(({ classId }) => classId && classId === item.classId).length
      const allowed = item.isRun
        ? limit > 0 && !today.some((other) => other.isRun)
        : studied + length <= limit * HOUR && sameClass < MAX_PER_CLASS_PER_DAY
      if (!allowed) return []
      const starts = []
      for (const [from, to] of openStretches(taken, Math.max(open, now.getTime()), close, gap, restAfter)) {
        for (let start = roundUp(from); start + length <= to; start += ROUND_TO) starts.push(start)
      }
      return starts
    })
    const distance = (start) => Math.abs(start - item.start)
    const best = options.reduce((a, b) => (a === null || distance(b) < distance(a) ? b : a), null)
    // Never delete work the student has started, even if there's nowhere else to put it.
    if (best === null && isStarted(item)) {
      kept.push(item)
      continue
    }
    if (best !== null) kept.push({ ...item, start: best, end: best + length })
    moved.push({ classId: item.classId ?? null, from: item.start, to: best })
  }

  kept.sort((a, b) => a.start - b.start)
  return {
    week: {
      ...week,
      sessions: kept.filter((item) => !item.isRun),
      runs: kept.filter((item) => item.isRun).map(({ start, end }) => [start, end]),
    },
    moved,
  }
}

export const hoursPlanned = (week) => sum(week.sessions.map(({ start, end }) => end - start)) / HOUR

export function weekIsOver(week, now = new Date()) {
  const start = new Date(week.start)
  return now >= new Date(start.getFullYear(), start.getMonth(), start.getDate() + 7)
}
