import { doneCount, isComplete, summaryReady, tasksOf } from './plan.js'

// A session on the schedule can hold the student's work:
// { goal, plan } for a plan with tasks, or { goal, own: true, summary } for studying their own way.

export const isStarted = (session) => Boolean(session.plan || session.own || session.done)

export function sessionStatus(session) {
  if (session.done) return 'Done'
  if (session.plan) return `${doneCount(session.plan)} of ${tasksOf(session.plan).length} tasks done`
  return session.own ? 'Started' : ''
}

// Every change to a session goes through here, so "done" always matches the work.
export function changeSession(session, change) {
  const next = { ...session, ...change }
  if (next.plan) return { ...next, done: isComplete(next.plan) }
  if (next.own) return { ...next, done: Boolean(next.done) && summaryReady(next.summary ?? '') }
  return { ...next, done: false }
}

export const CLEARED = { plan: null, own: false, summary: '', done: false }

export function replaceSession(schedule, id, change) {
  if (!schedule.week) return schedule
  const sessions = schedule.week.sessions.map((session) =>
    session.id === id ? changeSession(session, change) : session,
  )
  return { ...schedule, week: { ...schedule.week, sessions } }
}

// When a schedule is rebuilt, work from today on stays in the new week.
// Earlier work goes to the history, so nothing the student wrote is lost.
export function splitStarted(sessions, todayStart, classes) {
  const started = sessions.filter(isStarted)
  const known = new Set(classes.map(({ id }) => id))
  const keep = started.filter(({ start, classId }) => start >= todayStart && known.has(classId))
  return { keep, past: started.filter((session) => !keep.includes(session)) }
}
