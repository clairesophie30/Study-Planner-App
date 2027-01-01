import { useEffect, useRef, useState } from 'react'
import { MAX_SUMMARY, MIN_SUMMARY, summaryReady } from '../lib/plan.js'
import { formatStart } from '../lib/schedule.js'
import FieldError from './FieldError.jsx'

const SIZE_NAMES = { small: 'Small', medium: 'Medium', large: 'Large' }
const secondary = 'border-forest text-forest hover:bg-sage rounded-md border px-4 py-2 font-medium'

export default function TaskDetails({
  task,
  start,
  current,
  takeFocus,
  onSummary,
  onComplete,
  onUncheck,
  onEdit,
}) {
  const [finishing, setFinishing] = useState(false)
  const [error, setError] = useState('')
  const heading = useRef(null)
  const isCurrent = current?.id === task.id

  useEffect(() => {
    if (takeFocus) heading.current?.focus()
  }, [takeFocus])

  function handleSave(event) {
    event.preventDefault()
    if (summaryReady(task.summary)) return onComplete()
    const missing = MIN_SUMMARY - task.summary.trim().length
    setError(`Write at least ${MIN_SUMMARY} characters. You need ${missing} more.`)
    document.getElementById('summary')?.focus()
  }

  return (
    <section aria-label="Task details" className="bg-panel rounded-lg p-5 sm:p-6">
      <div className="flex items-start justify-between gap-4">
        <h2
          ref={heading}
          tabIndex={-1}
          className="font-heading min-w-0 text-2xl break-words outline-none"
        >
          {task.title}
        </h2>
        {!task.done && (
          <button type="button" onClick={onEdit} className={secondary}>
            Edit
          </button>
        )}
      </div>
      <p className="text-muted mt-1 text-sm">
        {SIZE_NAMES[task.size]}, {task.minutes} min, {formatStart(start)} to{' '}
        {formatStart(start + task.minutes)}
      </p>

      <ol className="mt-5 list-decimal space-y-2 pl-5">
        {task.steps.map((step, i) => (
          <li key={i} className="break-words">
            {step}
          </li>
        ))}
      </ol>
      {task.doneWhen && (
        <p className="mt-5 break-words">
          <strong className="font-medium">Done when:</strong> {task.doneWhen}
        </p>
      )}

      <div className="border-stone mt-6 border-t pt-5">
        {task.done && (
          <>
            <h3 className="font-medium">What you learned</h3>
            <p className="mt-2 break-words whitespace-pre-wrap">{task.summary}</p>
            <button type="button" onClick={onUncheck} className={`${secondary} mt-4`}>
              Uncheck task
            </button>
          </>
        )}

        {!task.done && !isCurrent && (
          <p className="text-muted">Finish “{current.title}” first. You can still edit this task.</p>
        )}

        {isCurrent && !finishing && (
          <button
            type="button"
            onClick={() => setFinishing(true)}
            className="bg-forest hover:bg-forest-dark rounded-md px-5 py-3 font-medium text-white"
          >
            Mark complete
          </button>
        )}

        {isCurrent && finishing && (
          <form onSubmit={handleSave} noValidate>
            <label htmlFor="summary" className="font-medium">
              What did you learn?
            </label>
            <textarea
              id="summary"
              autoFocus
              rows={4}
              maxLength={MAX_SUMMARY}
              value={task.summary}
              onChange={(event) => {
                setError('')
                onSummary(event.target.value)
              }}
              aria-invalid={Boolean(error)}
              aria-describedby={error ? 'summary-error' : 'summary-hint'}
              className={`mt-2 w-full rounded-md border px-3 py-3 ${error ? 'border-alert' : 'border-line'}`}
            />
            {!error && (
              <p id="summary-hint" className="text-muted mt-1 text-sm">
                Use your own words, at least {MIN_SUMMARY} characters.
              </p>
            )}
            <div role="alert">
              <FieldError id="summary-error" message={error} />
            </div>
            <div className="mt-4 flex flex-wrap gap-3">
              <button
                type="submit"
                className="bg-forest hover:bg-forest-dark rounded-md px-5 py-3 font-medium text-white"
              >
                Save and finish task
              </button>
              <button type="button" onClick={() => setFinishing(false)} className={secondary}>
                Not yet
              </button>
            </div>
          </form>
        )}
      </div>
    </section>
  )
}
