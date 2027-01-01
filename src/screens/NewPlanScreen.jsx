import { useEffect, useRef, useState } from 'react'
import {
  MAX_GOAL,
  MAX_MINUTES,
  MAX_SUBJECT,
  MIN_MINUTES,
  checkRequest,
} from '../../functions/shared/rules.js'
import { LIVE_AI, createAiPlan, createSamplePlan } from '../lib/generatePlan.js'

const TIME_OPTIONS = [30, 60, 90, 120]
const fieldClass = 'mt-2 w-full rounded-md border bg-panel px-3 py-3 text-ink'

function FieldError({ id, message }) {
  if (!message) return null
  return (
    <p id={id} className="text-alert mt-2 text-sm">
      {message}
    </p>
  )
}

export default function NewPlanScreen({ form, onChange, onPlan, live = LIVE_AI }) {
  const [errors, setErrors] = useState({})
  const [loading, setLoading] = useState(false)
  const [requestError, setRequestError] = useState('')
  const request = useRef(null)

  // Cancel a running request if the student leaves this screen.
  useEffect(() => () => request.current?.abort(), [])

  function update(field, value) {
    onChange({ ...form, [field]: value })
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function readForm() {
    const result = checkRequest(form)
    setErrors(result.errors)
    if (result.ok) return result.value
    document.getElementById(Object.keys(result.errors)[0])?.focus()
    return null
  }

  async function handleSubmit(event) {
    event.preventDefault()
    if (loading) return
    setRequestError('')
    const input = readForm()
    if (!input) return
    if (!live) return onPlan(createSamplePlan(input))

    const controller = new AbortController()
    request.current = controller
    setLoading(true)
    try {
      const plan = await createAiPlan(input, controller.signal)
      if (!controller.signal.aborted) onPlan(plan)
    } catch (error) {
      if (!controller.signal.aborted) {
        setRequestError(error.message)
        setLoading(false)
      }
    }
  }

  function showSample() {
    const input = readForm()
    if (input) onPlan(createSamplePlan(input))
  }

  const fieldProps = (field) => ({
    id: field,
    value: form[field],
    disabled: loading,
    onChange: (event) => update(field, event.target.value),
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `${field}-error` : undefined,
    className: `${fieldClass} ${errors[field] ? 'border-alert' : 'border-line'}`,
  })

  return (
    <>
      <h1 className="font-heading mb-8 text-3xl">What are you studying?</h1>

      <form className="space-y-6" onSubmit={handleSubmit} noValidate>
        <div>
          <label htmlFor="subject" className="font-medium">
            Subject
          </label>
          <input {...fieldProps('subject')} placeholder="Biology" maxLength={MAX_SUBJECT} />
          <FieldError id="subject-error" message={errors.subject} />
        </div>

        <fieldset disabled={loading}>
          <legend className="font-medium">Time for this session</legend>
          <div className="mt-2 grid grid-cols-4 gap-2">
            {TIME_OPTIONS.map((option) => {
              const selected = Number(form.minutes) === option
              return (
                <button
                  key={option}
                  type="button"
                  aria-pressed={selected}
                  aria-label={`${option} minutes`}
                  onClick={() => update('minutes', String(option))}
                  className={`border-forest rounded-md border py-3 ${
                    selected ? 'bg-forest text-white' : 'text-forest hover:bg-sage'
                  }`}
                >
                  {option}
                </button>
              )
            })}
          </div>
          <label htmlFor="minutes" className="text-muted mt-3 block text-sm">
            Or enter your own, from {MIN_MINUTES} to {MAX_MINUTES} minutes
          </label>
          <input
            {...fieldProps('minutes')}
            type="number"
            inputMode="numeric"
            min={MIN_MINUTES}
            max={MAX_MINUTES}
          />
          <FieldError id="minutes-error" message={errors.minutes} />
        </fieldset>

        <div>
          <label htmlFor="goal" className="font-medium">
            Goal
          </label>
          <textarea
            {...fieldProps('goal')}
            rows={2}
            placeholder="Pass Friday’s cell quiz"
            maxLength={MAX_GOAL}
          />
          <FieldError id="goal-error" message={errors.goal} />
        </div>

        {requestError && (
          <div role="alert" className="border-alert bg-panel rounded-md border p-4">
            <p>{requestError}</p>
            <button
              type="button"
              onClick={showSample}
              className="border-forest text-forest hover:bg-sage mt-3 rounded-md border px-4 py-2 font-medium"
            >
              Use a sample plan
            </button>
          </div>
        )}

        <div>
          <button
            type="submit"
            disabled={loading}
            className="bg-forest hover:bg-forest-dark disabled:bg-muted w-full rounded-md py-4 font-medium text-white"
          >
            {loading ? 'Making your plan…' : 'Generate plan'}
          </button>
          <p role="status" className="text-muted mt-2 text-center text-sm">
            {loading && 'The AI is writing your tasks.'}
            {!live && 'Demo mode: you’ll get a sample plan.'}
          </p>
        </div>
      </form>
    </>
  )
}
