import { DEFAULT_HOURS } from './freeTime.js'
import { DEFAULT_SETTINGS, buildWeek, hoursPlanned, limitFor, shareSessions, weekIsOver } from './weekPlan.js'

// A made-up week starting Sunday, March 7, 2027. The clocks change a week later.
const at = (day, hour, minute = 0) => new Date(2027, 2, day, hour, minute).getTime()
const now = new Date(at(7, 7))
const HOUR = 3_600_000
const busy = [
  [at(8, 8), at(8, 12)],
  [at(8, 13, 30), at(8, 16, 15)],
  [at(9, 18), at(9, 21)],
  [at(10, 8), at(10, 9)],
  [at(10, 11, 45), at(10, 14, 40)],
  [at(11, 8), at(11, 12)],
  [at(11, 13, 30), at(11, 14, 40)],
  [at(12, 11, 45), at(12, 13, 25)],
]
const course = (id, change) => ({
  id, name: id, credits: 4, difficulty: 'medium', confidence: 'medium', examDate: null, hours: null, ...change,
})
const classes = [course('a'), course('b', { difficulty: 'hard' }), course('c', { difficulty: 'easy' })]
const build = (change = {}) =>
  buildWeek({ classes, busy, hours: DEFAULT_HOURS, now, settings: { ...DEFAULT_SETTINGS, runs: 3 }, ...change })
const dayOf = (ms) => new Date(ms).getDate()
const count = (week, id) => week.sessions.filter((session) => session.classId === id).length

function expectRules(week, settings, events = busy) {
  const all = [...week.sessions.map(({ start, end }) => [start, end]), ...week.runs].sort((x, y) => x[0] - y[0])
  all.forEach(([start, end], i) => {
    if (i > 0) expect(start).toBeGreaterThanOrEqual(all[i - 1][1])
    expect(new Date(start).getHours()).toBeGreaterThanOrEqual(9)
    expect(end).toBeLessThanOrEqual(new Date(start).setHours(21, 0, 0, 0))
    for (const [from, to] of events) {
      expect(end + 15 * 60_000 <= from || start - 15 * 60_000 >= to).toBe(true)
    }
  })
  for (const { start } of week.sessions) {
    for (const [from, to] of events) {
      if (to - from >= 2 * HOUR && start >= to) expect(start - to).toBeGreaterThanOrEqual(HOUR)
    }
  }
  for (let day = 7; day < 14; day += 1) {
    const today = week.sessions.filter((session) => dayOf(session.start) === day)
    const limit = limitFor(new Date(2027, 2, day), settings, events)
    expect(hoursPlanned({ sessions: today })).toBeLessThanOrEqual(limit)
    for (const { id } of classes) {
      expect(today.filter((session) => session.classId === id).length).toBeLessThanOrEqual(2)
    }
  }
}

describe('buildWeek', () => {
  it('follows every rule for each session length and number of runs', () => {
    for (const sessionMinutes of [45, 60, 90]) {
      for (const runs of [0, 1, 3, 5]) {
        const settings = { ...DEFAULT_SETTINGS, sessionMinutes, runs }
        const week = build({ settings })
        expectRules(week, settings)
        expect(week.sessions.length).toBeGreaterThan(0)
        expect(week.runs).toHaveLength(runs)
      }
    }
  })

  it('gives fuller days less time and keeps Saturday free', () => {
    const week = build()
    const hours = [7, 8, 9, 10, 11, 12, 13].map((day) =>
      hoursPlanned({ sessions: week.sessions.filter((session) => dayOf(session.start) === day) }),
    )
    expect(hours).toEqual([3, 1, 3, 2, 2, 3, 0])
    expect(week.runs.every(([start]) => dayOf(start) !== 13)).toBe(true)
  })

  it('spreads runs out', () => {
    const days = build().runs.map(([start]) => dayOf(start))
    expect(days[1] - days[0]).toBeGreaterThanOrEqual(2)
    expect(days[2] - days[1]).toBeGreaterThanOrEqual(2)
  })

  it('cuts every class by about the same share when time is short', () => {
    const week = build()
    expect(week.hoursWanted).toBe(24)
    expect(hoursPlanned(week)).toBe(14)
    expect([count(week, 'a'), count(week, 'b'), count(week, 'c')]).toEqual([5, 6, 3])
  })

  it('plans only the hours asked for when there is plenty of time', () => {
    const week = build({ classes: [course('a', { hours: 3 }), course('b', { hours: 2 })], busy: [] })
    expect([count(week, 'a'), count(week, 'b')]).toEqual([3, 2])
    expect(new Set(week.sessions.map(({ start }) => dayOf(start))).size).toBe(5)
  })

  it('studies for an exam before the exam', () => {
    const week = build({
      classes: [course('a', { hours: 4 }), course('b', { hours: 4, examDate: '2027-03-10' })],
      busy: [],
    })
    const before = week.sessions.filter(({ classId, start }) => classId === 'b' && start < at(10, 0))
    expect(before.length).toBeGreaterThanOrEqual(3)
  })

  it('never plans in the past and handles a full week', () => {
    const late = new Date(at(7, 20, 30))
    expect(build({ now: late }).sessions.every(({ start }) => start >= late.getTime())).toBe(true)
    const full = build({ busy: [[at(6, 0), at(20, 0)]] })
    expect(full.sessions).toEqual([])
    expect(full.runs).toEqual([])
  })

  it('knows when the week is over', () => {
    const week = build()
    expect(weekIsOver(week, new Date(at(13, 23, 59)))).toBe(false)
    expect(weekIsOver(week, new Date(at(14, 0)))).toBe(true)
  })
})

describe('shareSessions', () => {
  it.each([
    [[4, 4], 10, [4, 4]],
    [[10, 10], 10, [5, 5]],
    [[20, 1], 5, [4, 1]],
    [[5, 5, 5], 2, [1, 1, 0]],
    [[3, 3], 0, [0, 0]],
  ])('%o into %s', (wanted, room, result) => {
    expect(shareSessions(wanted, room)).toEqual(result)
  })
})
