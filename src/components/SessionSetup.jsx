import { useEffect, useRef, useState } from 'react'
import { MAX_GOAL } from '../../functions/shared/rules.js'
import { LIVE_AI, createAiPlan, createSamplePlan } from '../lib/generatePlan.js'
import FieldError from './FieldError.jsx'

// Asks what the student wants to get done, then how they want to study.
export default function SessionSetup({
  subject,
  minutes,
  goal,
  ideas = [],
  onGoal,
  onPlan, onOwnWay, live = LIVE_AI }) {
  const [error, setError] = useState('')
  const [requestError, setRequestError] = useState('')
  const [loading, setLoading] = useState(false)
  const request = useRef(null)

  // Cancel a running request if the student leaves this screen.
  useEffect(() => () => request.current?.abort(), [])

  function readInput() {
    if (goal.trim()) return { subject, minutes, goal: goal.trim() }
    setError('Enter what you want to get done.')
    document.getElementById('session-goal')?.focus()
    return null
  }

  async function makePlan() {
    setRequestError('')
    const input = readInput()
    if (!input) return
    if (!live) return onPlan(createSamplePlan(input))
    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const plan = await createAiPlan(input, controller.signal)
      if (!controller.signal.aborted) onPlan(plan)
    } catch (failure) {
      if (!controller.signal.aborted) {
        setRequestError(failure.message)
        setLoading(false)
      }
    }
  }

  return (
    <div className="mt-8 max-w-md">
      <label htmlFor="session-goal" className="font-medium">
        What do you want to get done?
      </label>
      <textarea
        id="session-goal"
        rows={3}
        maxLength={MAX_GOAL}
        value={goal}
        disabled={loading}
        onChange={(event) => {
          setError('')
          onGoal(event.target.value)
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'session-goal-error' : undefined}
        className={`bg-panel mt-2 w-full rounded-md border px-3 py-3 ${error ? 'border-alert' : 'border-line'}`}
      />
      <div role="alert">
        <FieldError id="session-goal-error" message={error} />
      </div>

      {ideas.length > 0 && (
        <div className="mt-4">
          <h2 className="font-medium">Ideas from your syllabus</h2>
          <ul className="mt-2 space-y-2">
            {ideas.map((idea) => (
              <li key={idea}>
                <button
                  type="button"
                  disabled={loading}
                  onClick={() => {
                    setError('')
                    onGoal(idea.slice(0, MAX_GOAL))
                  }}
                  className="bg-sage text-forest hover:bg-stone w-full rounded-md px-4 py-2.5 text-left break-words"
                >
                  {idea}
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}

      {requestError && (
        <div role="alert" className="border-alert bg-panel mt-4 rounded-md border p-4">
          <p>{requestError}</p>
          <button
            type="button"
            onClick={() => {
              const input = readInput()
              if (input) onPlan(createSamplePlan(input))
            }}
            className="border-forest text-forest hover:bg-sage mt-3 rounded-md border px-4 py-2 font-medium"
          >
            Use a sample plan
          </button>
        </div>
      )}

      <div className="mt-5 space-y-3">
        <button
          type="button"
          disabled={loading}
          onClick={makePlan}
          className="bg-forest hover:bg-forest-dark disabled:bg-muted w-full rounded-md px-4 py-3.5 text-left text-white"
        >
          <span className="block font-medium">{loading ? 'Making your plan…' : 'Make me a plan'}</span>{' '}
          <span className="block text-sm">
            {live ? 'AI breaks it into timed tasks' : 'Demo mode: you’ll get a sample plan'}
          </span>
        </button>
        <button
          type="button"
          disabled={loading}
          onClick={() => {
            const input = readInput()
            if (input) onOwnWay(input.goal)
          }}
          className="border-forest text-forest hover:bg-sage disabled:border-stone disabled:text-muted w-full rounded-md border px-4 py-3.5 text-left"
        >
          <span className="block font-medium">Study my own way</span>{' '}
          <span className="block text-sm">Just write what you learned at the end</span>
        </button>
      </div>
    </div>
  )
}
