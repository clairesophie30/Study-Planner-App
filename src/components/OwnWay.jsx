import { useState } from 'react'
import { MAX_SUMMARY, MIN_SUMMARY, summaryReady } from '../lib/plan.js'
import FieldError from './FieldError.jsx'

const linkButton = 'text-forest rounded-md py-2 font-medium underline underline-offset-4'

// A session without tasks. Writing what was learned finishes it.
export default function OwnWay({ session, onChange, onStartOver }) {
  const [error, setError] = useState('')
  const summary = session.summary ?? ''

  function finish(event) {
    event.preventDefault()
    if (summaryReady(summary)) return onChange({ summary: summary.trim(), done: true })
    setError(
      `Write at least ${MIN_SUMMARY} characters. You need ${MIN_SUMMARY - summary.trim().length} more.`,
    )
    document.getElementById('session-summary')?.focus()
  }

  if (session.done) {
    return (
      <section className="bg-sage mt-8 max-w-2xl rounded-lg p-5 sm:p-6">
        <h2 className="font-heading text-2xl">Session done</h2>
        <h3 className="mt-4 font-medium">What you learned</h3>
        <p className="mt-1 break-words whitespace-pre-wrap">{summary}</p>
        <button type="button" onClick={() => onChange({ done: false })} className={`${linkButton} mt-3`}>
          Reopen session
        </button>
      </section>
    )
  }

  return (
    <form onSubmit={finish} noValidate className="bg-panel mt-8 max-w-2xl rounded-lg p-5 sm:p-6">
      <p>Study however works for you. When you’re finished, write what you learned.</p>
      <label htmlFor="session-summary" className="mt-5 block font-medium">
        What did you learn?
      </label>
      <textarea
        id="session-summary"
        rows={5}
        maxLength={MAX_SUMMARY}
        value={summary}
        onChange={(event) => {
          setError('')
          onChange({ summary: event.target.value })
        }}
        aria-invalid={Boolean(error)}
        aria-describedby={error ? 'session-summary-error' : 'session-summary-hint'}
        className={`mt-2 w-full rounded-md border px-3 py-3 ${error ? 'border-alert' : 'border-line'}`}
      />
      {!error && (
        <p id="session-summary-hint" className="text-muted mt-1 text-sm">
          Use your own words, at least {MIN_SUMMARY} characters.
        </p>
      )}
      <div role="alert">
        <FieldError id="session-summary-error" message={error} />
      </div>
      <div className="mt-4 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          className="bg-forest hover:bg-forest-dark rounded-md px-5 py-3 font-medium text-white"
        >
          Finish session
        </button>
        <button type="button" onClick={onStartOver} className={linkButton}>
          Start over
        </button>
      </div>
    </form>
  )
}
