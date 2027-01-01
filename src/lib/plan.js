import { reflow } from './schedule.js'

export const MAX_TASKS = 10
export const MIN_SUMMARY = 20
export const MAX_SUMMARY = 2000
export const MIN_TASK_MINUTES = 5
export const MAX_TASK_MINUTES = 240

// A plan holds a list of sessions so that multi-day plans can be added later.
export function createPlan({ subject, goal, minutes }, tasks, source) {
  const session = {
    minutes,
    breakAfterId: null,
    startsAt: null,
    eventId: null,
    tasks: tasks.map((task, i) => ({
      ...task,
      id: `task-${i + 1}`,
      minutes: 0,
      fixedMinutes: null,
      done: false,
      summary: '',
    })),
  }
  return { version: 1, subject, goal, source, sessions: [reflow(session)] }
}

export const tasksOf = (plan) => plan.sessions[0].tasks
export const doneCount = (plan) => tasksOf(plan).filter((task) => task.done).length
export const nextTask = (plan) => tasksOf(plan).find((task) => !task.done) ?? null
export const isComplete = (plan) => nextTask(plan) === null
export const summaryReady = (text) => text.trim().length >= MIN_SUMMARY

function withTasks(plan, tasks) {
  const [session, ...rest] = plan.sessions
  return { ...plan, sessions: [reflow({ ...session, tasks }), ...rest] }
}

const replaceTask = (plan, id, change) =>
  tasksOf(plan).map((task) => (task.id === id ? { ...task, ...change } : task))

const findOpen = (plan, id) => tasksOf(plan).find((task) => task.id === id && !task.done)

export const startOf = (plan) =>
  plan.sessions[0].startsAt ? new Date(plan.sessions[0].startsAt) : null

// Each action returns a new plan, or the same plan if the change isn't allowed.

export function scheduleSession(plan, start, eventId) {
  const [session, ...rest] = plan.sessions
  return { ...plan, sessions: [{ ...session, startsAt: start.toISOString(), eventId }, ...rest] }
}

export function writeSummary(plan, id, summary) {
  return findOpen(plan, id) ? withTasks(plan, replaceTask(plan, id, { summary })) : plan
}

export function completeTask(plan, id) {
  const task = nextTask(plan)
  if (task?.id !== id || !summaryReady(task.summary)) return plan
  return withTasks(plan, replaceTask(plan, id, { done: true, summary: task.summary.trim() }))
}

// Later tasks depend on this one, so they reopen too. Every summary is kept.
export function uncheckTask(plan, id) {
  const index = tasksOf(plan).findIndex((task) => task.id === id && task.done)
  if (index === -1) return plan
  return withTasks(
    plan,
    tasksOf(plan).map((task, i) => (i >= index ? { ...task, done: false } : task)),
  )
}

export function editTask(plan, id, { title, steps, doneWhen, size, fixedMinutes }) {
  if (!findOpen(plan, id)) return plan
  return withTasks(plan, replaceTask(plan, id, { title, steps, doneWhen, size, fixedMinutes }))
}

export function newTaskId(plan) {
  const numbers = tasksOf(plan).map((task) => Number(task.id.replace('task-', '')))
  return `task-${Math.max(0, ...numbers) + 1}`
}

export function addTask(plan, { title, steps, doneWhen, size, fixedMinutes }) {
  if (tasksOf(plan).length >= MAX_TASKS) return plan
  const id = newTaskId(plan)
  const task = { id, title, steps, doneWhen, size, fixedMinutes, minutes: 0, done: false, summary: '' }
  return withTasks(plan, [...tasksOf(plan), task])
}

export function deleteTask(plan, id) {
  if (!findOpen(plan, id) || tasksOf(plan).length === 1) return plan
  return withTasks(plan, tasksOf(plan).filter((task) => task.id !== id))
}

export function canMove(plan, id, direction) {
  const tasks = tasksOf(plan)
  const from = tasks.findIndex((task) => task.id === id)
  const other = tasks[from + direction]
  return from !== -1 && !tasks[from].done && Boolean(other) && !other.done
}

export function moveTask(plan, id, direction) {
  if (!canMove(plan, id, direction)) return plan
  const tasks = [...tasksOf(plan)]
  const from = tasks.findIndex((task) => task.id === id)
  ;[tasks[from], tasks[from + direction]] = [tasks[from + direction], tasks[from]]
  return withTasks(plan, tasks)
}

export function checkTask({ title, steps, doneWhen, minutes, size }) {
  const value = {
    title: title.trim(),
    steps: steps.split('\n').map((step) => step.trim()).filter(Boolean),
    doneWhen: doneWhen.trim(),
    size,
    fixedMinutes: String(minutes).trim() === '' ? null : Number(minutes),
  }
  const errors = {}
  if (!value.title) errors.title = 'Enter a task name.'
  if (value.steps.length === 0) errors.steps = 'Enter at least one step.'
  if (
    value.fixedMinutes !== null &&
    (!Number.isInteger(value.fixedMinutes) ||
      value.fixedMinutes < MIN_TASK_MINUTES ||
      value.fixedMinutes > MAX_TASK_MINUTES)
  )
    errors.minutes = `Enter a whole number from ${MIN_TASK_MINUTES} to ${MAX_TASK_MINUTES}, or leave this blank.`
  return { value, errors, ok: Object.keys(errors).length === 0 }
}
