import { SIZES } from '../../functions/shared/rules.js'

const KEY = 'study-planner:plan'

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

// Returns null if nothing is saved, storage is blocked, or the saved plan is damaged.
export function loadPlan() {
  try {
    const plan = JSON.parse(localStorage.getItem(KEY))
    return isPlan(plan) ? plan : null
  } catch {
    return null
  }
}

// Returns false if the browser refuses to save.
export function savePlan(plan) {
  try {
    if (plan) localStorage.setItem(KEY, JSON.stringify(plan))
    else localStorage.removeItem(KEY)
    return true
  } catch {
    return false
  }
}
