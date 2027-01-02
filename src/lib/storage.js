import { SIZES } from '../../functions/shared/rules.js'

const KEY = 'study-planner:plans'
const OLD_KEY = 'study-planner:plan'

const isText = (value) => typeof value === 'string'
const isMinutes = (value) => Number.isInteger(value) && value > 0

function isTask(task) {
  return (
    isText(task?.id) &&
    isText(task.title) &&
    isText(task.doneWhen) &&
    isText(task.summary) &&
    typeof task.done === 'boolean' &&
    SIZES.includes(task.size) &&
    isMinutes(task.minutes) &&
    (task.fixedMinutes === null || isMinutes(task.fixedMinutes)) &&
    Array.isArray(task.steps) &&
    task.steps.every(isText)
  )
}

// Plans saved before the calendar feature don't have these two values.
function hasValidStart({ startsAt, eventId }) {
  return (
    (startsAt == null || (isText(startsAt) && !Number.isNaN(Date.parse(startsAt)))) &&
    (eventId == null || isText(eventId))
  )
}

export function isPlan(plan) {
  return (
    plan?.version === 1 &&
    isText(plan.subject) &&
    isText(plan.goal) &&
    Array.isArray(plan.sessions) &&
    plan.sessions.length > 0 &&
    plan.sessions.every(
      (session) =>
        isMinutes(session?.minutes) &&
        hasValidStart(session) &&
        Array.isArray(session.tasks) &&
        session.tasks.length > 0 &&
        session.tasks.every(isTask),
    )
  )
}

function read(key) {
  try {
    return JSON.parse(localStorage.getItem(key))
  } catch {
    return null
  }
}

// Returns every saved plan as { id, plan }. A damaged plan is skipped without losing the others.
export function loadPlans() {
  const saved = read(KEY)
  if (Array.isArray(saved?.plans)) {
    return saved.plans.filter((entry) => isText(entry?.id) && isPlan(entry.plan))
  }
  // Earlier versions saved a single plan.
  const plan = read(OLD_KEY)
  return isPlan(plan) ? [{ id: 'first', plan }] : []
}

// Returns false if the browser refuses to save.
export function savePlans(plans) {
  try {
    if (plans.length > 0) localStorage.setItem(KEY, JSON.stringify({ version: 1, plans }))
    else localStorage.removeItem(KEY)
    localStorage.removeItem(OLD_KEY)
    return true
  } catch {
    return false
  }
}
