import {
  MAX_TASKS,
  addTask,
  checkTask,
  completeTask,
  createPlan,
  deleteTask,
  editTask,
  moveTask,
  tasksOf,
  uncheckTask,
  writeSummary,
} from './plan.js'
import { minutesOver, timelineItems } from './schedule.js'

const LEARNED = 'The nucleus holds the DNA.'
const details = { title: 'New', steps: ['Do it.'], doneWhen: '', size: 'small', fixedMinutes: null }
const make = (sizes = ['small', 'medium', 'medium', 'large'], minutes = 85) =>
  createPlan(
    { subject: 'Biology', goal: 'Pass', minutes },
    sizes.map((size, i) => ({ title: `Task ${i + 1}`, size, steps: ['Go.'], doneWhen: 'Done.' })),
    'ai',
  )
const finish = (plan, id) => completeTask(writeSummary(plan, id, LEARNED), id)
const minutes = (plan) => tasksOf(plan).map((task) => task.minutes)
const ids = (plan) => tasksOf(plan).map((task) => task.id)
const done = (plan) => tasksOf(plan).map((task) => task.done)
const breakSpot = (plan) => timelineItems(plan.sessions[0]).findIndex((item) => item.type === 'break')

describe('finishing tasks', () => {
  it('needs a summary of at least 20 characters, not counting outer spaces', () => {
    const plan = make()
    expect(done(completeTask(writeSummary(plan, 'task-1', `${'a'.repeat(19)}     `), 'task-1'))[0]).toBe(false)
    expect(done(completeTask(writeSummary(plan, 'task-1', 'a'.repeat(20)), 'task-1'))[0]).toBe(true)
  })

  it('only finishes the next task in order', () => {
    expect(done(finish(make(), 'task-2'))).toEqual([false, false, false, false])
  })

  it('reopens later tasks when one is unchecked, and keeps every summary', () => {
    const plan = uncheckTask(finish(finish(make(), 'task-1'), 'task-2'), 'task-1')
    expect(done(plan)).toEqual([false, false, false, false])
    expect(tasksOf(plan).slice(0, 2).map((task) => task.summary)).toEqual([LEARNED, LEARNED])
  })
})

describe('time', () => {
  it('shares time again when a size changes', () => {
    const plan = editTask(make(), 'task-1', { ...details, size: 'large' })
    expect(minutes(plan)).toEqual([25, 15, 15, 25])
    expect(minutesOver(plan.sessions[0])).toBe(0)
  })

  it('keeps exact minutes and finished tasks fixed', () => {
    let plan = finish(make(), 'task-1')
    plan = editTask(plan, 'task-2', { ...details, fixedMinutes: 40 })
    expect(minutes(plan)).toEqual([10, 40, 10, 20])
    expect(minutesOver(plan.sessions[0])).toBe(0)
  })

  it('reports a plan that runs over, and never drops a task below 5 minutes', () => {
    const plan = editTask(make(), 'task-4', { ...details, fixedMinutes: 80 })
    expect(minutes(plan)).toEqual([5, 5, 5, 80])
    expect(minutesOver(plan.sessions[0])).toBe(15)
  })

  it('reports unplanned time', () => {
    const plan = editTask(make(['small'], 30), 'task-1', { ...details, fixedMinutes: 20 })
    expect(minutesOver(plan.sessions[0])).toBe(-10)
  })

  it('does not move a break the student has already passed', () => {
    let plan = make()
    expect(breakSpot(plan)).toBe(2)
    plan = finish(finish(finish(plan, 'task-1'), 'task-2'), 'task-3')
    plan = editTask(plan, 'task-4', { ...details, fixedMinutes: 120 })
    expect(breakSpot(plan)).toBe(2)
  })

  it('drops the break when only one task is left', () => {
    const plan = deleteTask(make(['small', 'large']), 'task-1')
    expect(breakSpot(plan)).toBe(-1)
    expect(minutes(plan)).toEqual([85])
  })
})

describe('changing the list', () => {
  it('locks finished tasks', () => {
    const plan = finish(make(), 'task-1')
    expect(editTask(plan, 'task-1', details)).toBe(plan)
    expect(deleteTask(plan, 'task-1')).toBe(plan)
    expect(moveTask(plan, 'task-1', 1)).toBe(plan)
    expect(moveTask(plan, 'task-2', -1)).toBe(plan)
  })

  it('moves tasks but not past either end', () => {
    const plan = make()
    expect(ids(moveTask(plan, 'task-2', -1))).toEqual(['task-2', 'task-1', 'task-3', 'task-4'])
    expect(moveTask(plan, 'task-1', -1)).toBe(plan)
    expect(moveTask(plan, 'task-4', 1)).toBe(plan)
  })

  it('adds up to 10 tasks, each with its own ID', () => {
    let plan = deleteTask(make(), 'task-2')
    for (let i = 0; i < 12; i += 1) plan = addTask(plan, details)
    expect(tasksOf(plan)).toHaveLength(MAX_TASKS)
    expect(new Set(ids(plan)).size).toBe(MAX_TASKS)
  })

  it('keeps the last task', () => {
    const plan = make(['small'], 30)
    expect(deleteTask(plan, 'task-1')).toBe(plan)
  })
})

describe('checkTask', () => {
  const draft = { title: 'Read', steps: 'One\n\n Two ', doneWhen: '', size: 'small', minutes: '' }

  it('turns lines into steps and blank minutes into no fixed time', () => {
    const { value, ok } = checkTask(draft)
    expect(ok).toBe(true)
    expect(value.steps).toEqual(['One', 'Two'])
    expect(value.fixedMinutes).toBeNull()
  })

  it.each([
    ['title', { title: ' ' }],
    ['steps', { steps: '\n' }],
    ['minutes', { minutes: '4' }],
    ['minutes', { minutes: '10.5' }],
    ['minutes', { minutes: '241' }],
  ])('rejects a bad %s', (field, change) => {
    expect(checkTask({ ...draft, ...change }).errors[field]).toBeTruthy()
  })
})
