import { DEFAULT_HOURS } from './freeTime.js'
import { createSamplePlan } from './generatePlan.js'
import { completeTask, tasksOf, writeSummary } from './plan.js'
import { CLEARED, changeSession, isStarted, replaceSession, sessionStatus, splitStarted } from './sessions.js'
import { DEFAULT_SETTINGS, adjustWeek, buildWeek, hoursPlanned } from './weekPlan.js'

const LEARNED = 'Stress is force over area.'
const at = (day, hour, minute = 0) => new Date(2027, 0, day, hour, minute).getTime()
const base = { id: 'session-1', classId: 'a', start: at(4, 10), end: at(4, 11) }
const plan = createSamplePlan({ subject: 'Physics', goal: 'Review', minutes: 60 })
const finished = tasksOf(plan).reduce((next, { id }) => completeTask(writeSummary(next, id, LEARNED), id), plan)
const course = (id) => ({
  id, name: id, credits: 4, difficulty: 'medium', confidence: 'medium', examDate: null, hours: null,
})

describe('changeSession', () => {
  it('is done only when every task is done', () => {
    const started = changeSession(base, { plan, goal: 'Review' })
    expect(started.done).toBe(false)
    expect(sessionStatus(started)).toBe('0 of 4 tasks done')
    expect(changeSession(started, { plan: finished }).done).toBe(true)
  })

  it('needs a real summary when studying without tasks', () => {
    const own = changeSession(base, { own: true })
    expect(sessionStatus(own)).toBe('Started')
    expect(changeSession(own, { summary: 'short', done: true }).done).toBe(false)
    expect(changeSession(own, { summary: LEARNED, done: true }).done).toBe(true)
  })

  it('can start over', () => {
    expect(isStarted(changeSession(base, { plan }))).toBe(true)
    expect(isStarted(changeSession(changeSession(base, { plan: finished }), CLEARED))).toBe(false)
  })

  it('changes only the chosen session', () => {
    const other = { ...base, id: 'session-2' }
    const next = replaceSession({ week: { sessions: [base, other] } }, 'session-1', { own: true })
    expect(next.week.sessions.map(isStarted)).toEqual([true, false])
    expect(next.week.sessions[1]).toBe(other)
  })
})

describe('rebuilding a week', () => {
  const classes = [course('a'), course('b')]
  const now = new Date(at(4, 7))
  const options = { classes, settings: DEFAULT_SETTINGS, busy: [], hours: DEFAULT_HOURS, now }

  it('keeps started work from today and saves the rest', () => {
    const old = { ...base, id: 'old', start: at(3, 10), end: at(3, 11), own: true }
    const today = { ...base, own: true }
    const gone = { ...base, id: 'gone', classId: 'deleted', own: true }
    const { keep, past } = splitStarted([old, today, gone, { ...base, id: 'new' }], at(4, 0), classes)
    expect(keep).toEqual([today])
    expect(past).toEqual([old, gone])
  })

  it('plans around started sessions without going over any limit', () => {
    const kept = [{ ...base, plan, done: false }, { ...base, id: 'session-2', start: at(5, 9), end: at(5, 10), own: true }]
    const week = buildWeek({ ...options, kept })
    expect(week.sessions).toEqual(expect.arrayContaining(kept))
    expect(new Set(week.sessions.map(({ id }) => id)).size).toBe(week.sessions.length)
    week.sessions.forEach(({ start }, i) => {
      if (i > 0) expect(start).toBeGreaterThanOrEqual(week.sessions[i - 1].end)
    })
    for (let day = 4; day < 11; day += 1) {
      const today = week.sessions.filter(({ start }) => new Date(start).getDate() === day)
      expect(hoursPlanned({ sessions: today })).toBeLessThanOrEqual(3)
      for (const { id } of classes) {
        expect(today.filter(({ classId }) => classId === id).length).toBeLessThanOrEqual(2)
      }
    }
    expect(hoursPlanned(week)).toBe(hoursPlanned(buildWeek(options)))
  })

  const move = (session, busy) =>
    adjustWeek({
      week: { start: at(4, 0), sessions: [session], runs: [] },
      settings: DEFAULT_SETTINGS, busy, hours: DEFAULT_HOURS, now,
    })

  it('moves a plan with its session', () => {
    const { week, moved } = move({ ...base, plan }, [[base.start, base.end]])
    expect(moved).toHaveLength(1)
    expect(week.sessions[0].start).not.toBe(base.start)
    expect(week.sessions[0].plan).toBe(plan)
  })

  it('never moves finished sessions or deletes started ones', () => {
    const done = { ...base, own: true, summary: LEARNED, done: true }
    expect(move(done, [[base.start, base.end]]).moved).toEqual([])
    const full = move({ ...base, plan }, [[at(4, 0), at(12, 0)]])
    expect(full.week.sessions).toEqual([{ ...base, plan }])
    expect(full.moved).toEqual([])
  })
})
