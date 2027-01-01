import { sampleTasks } from './samplePlan.js'
import { buildSchedule } from './schedule.js'

// Sample plans are the default. The live site will be built with VITE_AI_MODE=live.
export const LIVE_AI = import.meta.env.VITE_AI_MODE === 'live'

const OFFLINE = 'Couldn’t reach the AI. Check your connection and try again, or use a sample plan.'

// A plan holds a list of sessions so that multi-day plans can be added later.
function toPlan({ subject, goal, minutes }, tasks, source) {
  return { subject, goal, source, sessions: [{ minutes, items: buildSchedule(tasks, minutes) }] }
}

export function createSamplePlan(input) {
  return toPlan(input, sampleTasks(input.minutes), 'sample')
}

export async function createAiPlan(input, signal) {
  let response
  let body
  try {
    response = await fetch('/api/plan', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(input),
      signal,
    })
    body = await response.json()
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error(OFFLINE, { cause: error })
  }
  if (!response.ok) throw new Error(body.error ?? OFFLINE)
  return toPlan(input, body.tasks, 'ai')
}
