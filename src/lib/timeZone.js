// The schedule can use a time zone other than the computer's, such as the one at school.
// toWall turns a real time into a date whose local hours match the clocks in that zone.
// fromWall turns it back. Planning happens in wall time, and only real times are saved.

export const US_ZONES = [
  ['America/New_York', 'Eastern'],
  ['America/Chicago', 'Central'],
  ['America/Denver', 'Mountain'],
  ['America/Phoenix', 'Arizona'],
  ['America/Los_Angeles', 'Pacific'],
  ['America/Anchorage', 'Alaska'],
  ['Pacific/Honolulu', 'Hawaii'],
]

export const computerZone = () => Intl.DateTimeFormat().resolvedOptions().timeZone

export function isZone(timeZone) {
  try {
    Intl.DateTimeFormat('en-US', { timeZone })
    return true
  } catch {
    return false
  }
}

const formats = new Map()
function partsIn(ms, timeZone) {
  if (!formats.has(timeZone)) {
    formats.set(
      timeZone,
      new Intl.DateTimeFormat('en-US', {
        timeZone,
        hourCycle: 'h23',
        year: 'numeric',
        month: 'numeric',
        day: 'numeric',
        hour: 'numeric',
        minute: 'numeric',
        second: 'numeric',
      }),
    )
  }
  return Object.fromEntries(
    formats.get(timeZone).formatToParts(ms).map(({ type, value }) => [type, Number(value)]),
  )
}

export function toWall(time, timeZone) {
  const ms = Number(time)
  if (!timeZone) return new Date(ms)
  const { year, month, day, hour, minute, second } = partsIn(ms, timeZone)
  return new Date(year, month - 1, day, hour, minute, second)
}

export const wallNow = (timeZone) => toWall(Date.now(), timeZone)

export function fromWall(time, timeZone) {
  const date = new Date(Number(time))
  if (!timeZone) return date
  const wanted = Date.UTC(
    date.getFullYear(), date.getMonth(), date.getDate(),
    date.getHours(), date.getMinutes(), date.getSeconds(),
  )
  const shownAs = (ms) => {
    const { year, month, day, hour, minute, second } = partsIn(ms, timeZone)
    return Date.UTC(year, month - 1, day, hour, minute, second)
  }
  // The second pass fixes the guess on days when the clocks change.
  const guess = wanted - (shownAs(wanted) - wanted)
  return new Date(guess - (shownAs(guess) - wanted))
}

export const rangesToWall = (ranges, timeZone) =>
  ranges.map(([start, end, ...rest]) => [
    toWall(start, timeZone).getTime(),
    toWall(end, timeZone).getTime(),
    ...rest,
  ])

const moveWeek = (week, move) => ({
  ...week,
  start: move(week.start).getTime(),
  sessions: week.sessions.map((session) => ({
    ...session,
    start: move(session.start).getTime(),
    end: move(session.end).getTime(),
  })),
  runs: week.runs.map(([start, end]) => [move(start).getTime(), move(end).getTime()]),
})
export const weekToWall = (week, timeZone) => moveWeek(week, (ms) => toWall(ms, timeZone))
export const weekFromWall = (week, timeZone) => moveWeek(week, (ms) => fromWall(ms, timeZone))

export function zoneName(timeZone, now = Date.now()) {
  const parts = new Intl.DateTimeFormat('en-US', { timeZone, timeZoneName: 'longGeneric' }).formatToParts(now)
  return parts.find(({ type }) => type === 'timeZoneName').value
}

// A name like "Eastern Time", or '' when the schedule already matches the computer's clock.
export function zoneNote(timeZone, now = Date.now()) {
  if (!timeZone || toWall(now, timeZone).getTime() === toWall(now, computerZone()).getTime()) return ''
  return zoneName(timeZone, now)
}
