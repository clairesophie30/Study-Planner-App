import { DEFAULT_HOURS } from './freeTime.js'
import { DEFAULT_SETTINGS, adjustWeek, buildWeek } from './weekPlan.js'

const at = (day, hour, minute = 0) => new Date(2027, 0, day, hour, minute).getTime()
const now = new Date(at(3, 7))
const course = (id) => ({
  id, name: id, credits: 4, difficulty: 'medium', confidence: 'medium', examDate: null, hours: null,
})
const settings = { ...DEFAULT_SETTINGS, runs: 3 }
const week = buildWeek({ classes: [course('a'), course('b')], settings, busy: [], hours: DEFAULT_HOURS, now })
const adjust = (busy, change) => adjustWeek({ week, settings, busy, hours: DEFAULT_HOURS, now, ...change })
const all = ({ sessions, runs }) => [...sessions.map(({ start, end }) => [start, end]), ...runs]

describe('adjustWeek', () => {
  it('changes nothing when nothing clashes', () => {
    const result = adjust([[at(9, 9), at(9, 20)]])
    expect(result.week).toBe(week)
    expect(result.moved).toEqual([])
  })

  it('moves only the session that clashes, and keeps every rule', () => {
    const target = week.sessions[2]
    const busy = [[target.start + 600_000, target.end]]
    const result = adjust(busy)
    expect(result.moved).toEqual([{ classId: target.classId, from: target.start, to: expect.any(Number) }])
    expect(result.week.sessions).toHaveLength(week.sessions.length)
    const same = (session) => week.sessions.some((old) => old.id === session.id && old.start === session.start)
    expect(result.week.sessions.filter((session) => !same(session))).toHaveLength(1)
    const times = all(result.week).sort((x, y) => x[0] - y[0])
    times.forEach(([start, end], i) => {
      expect(busy.every(([from, to]) => end <= from || start >= to)).toBe(true)
      if (i > 0) expect(start).toBeGreaterThanOrEqual(times[i - 1][1])
    })
  })

  it('moves a run to a day without one', () => {
    const [start, end] = week.runs[0]
    const day = new Date(start).getDate()
    const result = adjust([[at(day, 0), at(day + 1, 0)]])
    expect(result.week.runs).not.toContainEqual([start, end])
    expect(new Set(result.week.runs.map(([from]) => new Date(from).getDate())).size).toBe(result.week.runs.length)
  })

  it('removes sessions when the rest of the week is full', () => {
    const result = adjust([[at(3, 0), at(10, 0)]])
    expect(all(result.week)).toEqual([])
    expect(result.moved.every(({ to }) => to === null)).toBe(true)
  })

  it('leaves past sessions alone', () => {
    const later = new Date(at(5, 12))
    const result = adjust([[at(3, 0), at(5, 11)]], { now: later })
    expect(result.moved.every(({ from }) => from > later.getTime())).toBe(true)
  })
})
