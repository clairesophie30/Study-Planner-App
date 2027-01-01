import { createPlan } from './plan.js'
import { sampleTasks } from './samplePlan.js'

// Sample plans are the default. The live site will be built with VITE_AI_MODE=live.
export const LIVE_AI = import.meta.env.VITE_AI_MODE === 'live'

const OFFLINE = 'Couldn’t reach the AI. Check your connection and try again, or use a sample plan.'

export function createSamplePlan(input) {
  return createPlan(input, sampleTasks(input.minutes), 'sample')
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
  return createPlan(input, body.tasks, 'ai')
}
