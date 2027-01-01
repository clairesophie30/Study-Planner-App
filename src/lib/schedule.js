const WEIGHTS = { small: 1, medium: 2, large: 3 }
const STEP = 5
const BREAK_MINUTES = 5

function breakMinutesFor(session) {
  return session.minutes > 60 && session.tasks.length > 1 ? BREAK_MINUTES : 0
}

// Splits minutes 1:2:3 by size, in 5-minute blocks. Every task gets at least one block.
export function splitMinutes(total, sizes) {
  const blocks = Math.floor(total / STEP)
  if (sizes.length === 0 || blocks < sizes.length) {
    throw new Error('Not enough time for this many tasks')
  }

  const weights = sizes.map((size) => WEIGHTS[size])
  const weightSum = weights.reduce((sum, weight) => sum + weight, 0)
  const ideal = weights.map((weight) => (blocks * weight) / weightSum)
  const result = ideal.map((share) => Math.max(1, Math.floor(share)))
  let left = blocks - result.reduce((sum, count) => sum + count, 0)

  while (left !== 0) {
    const direction = Math.sign(left)
    let pick = -1
    for (let i = 0; i < result.length; i += 1) {
      if (direction < 0 && result[i] === 1) continue
      const gap = direction * (ideal[i] - result[i])
      if (pick === -1 || gap > direction * (ideal[pick] - result[pick])) pick = i
    }
    result[pick] += direction
    left -= direction
  }

  const minutes = result.map((count) => count * STEP)
  // Minutes that don't fill a block go to the biggest task.
  minutes[weights.indexOf(Math.max(...weights))] += total % STEP
  return minutes
}

const sumMinutes = (tasks) => tasks.reduce((sum, task) => sum + task.minutes, 0)

// Finished tasks and exact times stay put. The other tasks share what's left by size.
function assignMinutes(session) {
  const isFlexible = (task) => !task.done && !task.fixedMinutes
  const flexible = session.tasks.filter(isFlexible)
  const used = session.tasks
    .filter((task) => !isFlexible(task))
    .reduce((sum, task) => sum + (task.done ? task.minutes : task.fixedMinutes), 0)
  const left = session.minutes - breakMinutesFor(session) - used

  const shares =
    left >= flexible.length * STEP && flexible.length > 0
      ? splitMinutes(left, flexible.map((task) => task.size))
      : flexible.map(() => STEP)

  let next = 0
  return session.tasks.map((task) => {
    if (task.done) return task
    return { ...task, minutes: task.fixedMinutes ?? shares[next++] }
  })
}

// Puts the break at the gap closest to halfway, unless the student has already passed it.
function placeBreak(session, tasks) {
  if (!breakMinutesFor(session)) return null
  const doneCount = tasks.filter((task) => task.done).length
  const current = tasks.findIndex((task) => task.id === session.breakAfterId)
  if (current !== -1 && current < doneCount - 1) return session.breakAfterId

  const middle = sumMinutes(tasks) / 2
  const first = Math.min(Math.max(doneCount - 1, 0), tasks.length - 2)
  let elapsed = 0
  let best = { id: null, distance: Infinity }
  tasks.slice(0, -1).forEach((task, i) => {
    elapsed += task.minutes
    const distance = Math.abs(elapsed - middle)
    if (i >= first && distance < best.distance) best = { id: task.id, distance }
  })
  return best.id
}

// Run this after every change to a session's tasks.
export function reflow(session) {
  const tasks = assignMinutes(session)
  return { ...session, tasks, breakAfterId: placeBreak(session, tasks) }
}

// Lists tasks and the break in order, each with a start time counted from 0.
export function timelineItems(session) {
  const items = []
  let start = 0
  for (const task of session.tasks) {
    items.push({ type: 'task', id: task.id, start, minutes: task.minutes, task })
    start += task.minutes
    if (task.id === session.breakAfterId) {
      items.push({ type: 'break', id: 'break', start, minutes: BREAK_MINUTES })
      start += BREAK_MINUTES
    }
  }
  return items
}

// Positive when the plan runs over the session, negative when time is left.
export function minutesOver(session) {
  return sumMinutes(session.tasks) + breakMinutesFor(session) - session.minutes
}

export function formatStart(minutes) {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}
