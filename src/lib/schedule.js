const WEIGHTS = { small: 1, medium: 2, large: 3 }
const STEP = 5
export const BREAK_MINUTES = 5

export function breakMinutesFor(sessionMinutes) {
  return sessionMinutes > 60 ? BREAK_MINUTES : 0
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

// Returns tasks and the break in order, each with a start time counted from 0.
export function buildSchedule(tasks, sessionMinutes) {
  const pause = breakMinutesFor(sessionMinutes)
  const workMinutes = sessionMinutes - pause
  const minutes = splitMinutes(workMinutes, tasks.map((task) => task.size))

  // Put the break at the gap between tasks that is closest to halfway.
  let breakAfter = -1
  if (pause) {
    let elapsed = 0
    let closest = Infinity
    for (let i = 0; i < tasks.length - 1; i += 1) {
      elapsed += minutes[i]
      const distance = Math.abs(elapsed - workMinutes / 2)
      if (distance < closest) {
        closest = distance
        breakAfter = i
      }
    }
  }

  const items = []
  let start = 0
  tasks.forEach((task, i) => {
    items.push({ ...task, type: 'task', id: `task-${i + 1}`, minutes: minutes[i], start })
    start += minutes[i]
    if (i === breakAfter) {
      items.push({ type: 'break', id: 'break', minutes: pause, start })
      start += pause
    }
  })
  return items
}

export function formatStart(minutes) {
  return `${Math.floor(minutes / 60)}:${String(minutes % 60).padStart(2, '0')}`
}
