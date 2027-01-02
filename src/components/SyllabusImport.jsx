import { useEffect, useRef, useState } from 'react'
import { ITEM_TYPES, MAX_ITEMS, isDate } from '../../functions/shared/syllabusRules.js'
import { toDateText } from '../lib/dates.js'
import { LIVE_AI } from '../lib/generatePlan.js'
import { readPdfText, readSyllabus, sampleItems } from '../lib/syllabus.js'
import FieldError from './FieldError.jsx'

const GROUPS = { exam: 'Exams', assignment: 'Assignments', topic: 'Weekly topics' }
const ONE = { exam: 'exam', assignment: 'assignment', topic: 'topic' }
const primary =
  'bg-forest hover:bg-forest-dark disabled:bg-muted rounded-md px-5 py-3 font-medium text-white'
const secondary =
  'border-forest text-forest hover:bg-sage inline-block cursor-pointer rounded-md border px-5 py-3 font-medium'
const linkButton = 'text-forest rounded-md py-2 font-medium underline underline-offset-4'

const toRows = (items) =>
  items.map((item, i) => ({ ...item, key: i, date: item.date ?? '', keep: Boolean(item.date) }))

function Review({ rows, onRows, onSave, onAgain, onCancel }) {
  const [tried, setTried] = useState(false)
  const problem = (row) => {
    if (!row.keep) return ''
    if (!row.title.trim()) return 'Enter a name, or uncheck this.'
    return isDate(row.date) ? '' : 'Choose a date, or uncheck this.'
  }
  const update = (key, change) =>
    onRows(rows.map((row) => (row.key === key ? { ...row, ...change } : row)))

  function save(event) {
    event.preventDefault()
    setTried(true)
    const bad = rows.find(problem)
    if (bad) return document.getElementById(`item-${bad.key}-${bad.title.trim() ? 'date' : 'title'}`)?.focus()
    onSave(
      rows
        .filter(({ keep }) => keep)
        .map(({ type, title, date }) => ({ type, title: title.trim(), date }))
        .sort((a, b) => a.date.localeCompare(b.date)),
    )
  }

  return (
    <form onSubmit={save} noValidate className="mt-6">
      <p className="text-muted">
        Check these against your syllabus, because AI can misread dates. Nothing is saved until you
        click Save.
      </p>
      {ITEM_TYPES.map((type) => (
        <fieldset key={type} className="mt-8">
          <legend className="font-heading text-xl">{GROUPS[type]}</legend>
          <ul className="mt-3 space-y-2">
            {rows
              .filter((row) => row.type === type)
              .map((row) => {
                const name = row.title || `New ${ONE[type]}`
                const error = tried ? problem(row) : ''
                return (
                  <li key={row.key} className="bg-panel rounded-md p-3">
                    <div className="flex flex-wrap items-center gap-3">
                      <input
                        type="checkbox"
                        aria-label={`Keep ${name}`}
                        checked={row.keep}
                        onChange={(event) => update(row.key, { keep: event.target.checked })}
                        className="accent-forest h-5 w-5 shrink-0"
                      />
                      <input
                        id={`item-${row.key}-title`}
                        aria-label={`Name of ${name}`}
                        maxLength={120}
                        value={row.title}
                        onChange={(event) => update(row.key, { title: event.target.value })}
                        className="border-line min-w-0 flex-1 basis-40 rounded-md border px-3 py-2"
                      />
                      <input
                        id={`item-${row.key}-date`}
                        type="date"
                        aria-label={`Date of ${name}`}
                        aria-describedby={error ? `item-${row.key}-error` : undefined}
                        value={row.date}
                        onChange={(event) =>
                          update(row.key, { date: event.target.value, keep: Boolean(event.target.value) || row.keep })
                        }
                        className="border-line rounded-md border px-3 py-2"
                      />
                    </div>
                    <FieldError id={`item-${row.key}-error`} message={error} />
                  </li>
                )
              })}
          </ul>
          {rows.length < MAX_ITEMS && (
            <button
              type="button"
              onClick={() =>
                onRows([
                  ...rows,
                  { type, title: '', date: '', keep: true, key: Math.max(-1, ...rows.map(({ key }) => key)) + 1 },
                ])
              }
              className={`${linkButton} mt-1`}
            >
              Add {ONE[type] === 'topic' ? 'a' : 'an'} {ONE[type]}
            </button>
          )}
        </fieldset>
      ))}
      <div className="mt-8 flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="submit" className={primary}>
          Save to my class
        </button>
        <button type="button" onClick={onAgain} className={linkButton}>
          Read a different syllabus
        </button>
        <button type="button" onClick={onCancel} className={linkButton}>
          Cancel
        </button>
      </div>
    </form>
  )
}

export default function SyllabusImport({ course, onSave, onCancel, live = LIVE_AI }) {
  const [rows, setRows] = useState(() => (course.syllabus?.length ? toRows(course.syllabus) : null))
  const [text, setText] = useState('')
  const [step, setStep] = useState('')
  const [error, setError] = useState('')
  const request = useRef(null)

  useEffect(() => () => request.current?.abort(), [])

  async function read(getText) {
    const controller = new AbortController()
    request.current = controller
    setError('')
    try {
      setStep('Opening your syllabus…')
      const syllabus = await getText()
      if (controller.signal.aborted) return
      setStep('Finding dates and topics. This can take up to a minute…')
      const items = live
        ? await readSyllabus(
            { className: course.name, text: syllabus, today: toDateText(new Date()) },
            controller.signal,
          )
        : sampleItems()
      if (controller.signal.aborted) return
      if (items.length === 0) setError('No dates or topics were found. Try pasting the schedule part.')
      else setRows(toRows(items))
    } catch (failure) {
      if (!controller.signal.aborted) setError(failure.message)
    }
    if (!controller.signal.aborted) setStep('')
  }

  if (rows) {
    return (
      <Review
        rows={rows}
        onRows={setRows}
        onSave={onSave}
        onAgain={() => setRows(null)}
        onCancel={onCancel}
      />
    )
  }

  const busy = step !== ''
  return (
    <div className="mt-6 space-y-8">
      <p className="text-muted">
        {live
          ? 'The PDF stays in this browser. Its text goes to OpenAI to find dates, with email addresses and phone numbers removed.'
          : 'Demo mode: you’ll get made-up dates, and nothing is sent to AI.'}
      </p>
      <div className="border-line has-focus-visible:outline-forest rounded-lg border border-dashed p-6 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
        <label htmlFor="syllabus-file" className={secondary}>
          Choose syllabus PDF
        </label>
        <input
          id="syllabus-file"
          type="file"
          accept=".pdf,application/pdf"
          disabled={busy}
          onChange={(event) => {
            const [file] = event.target.files
            event.target.value = ''
            if (file) read(() => readPdfText(file))
          }}
          className="sr-only"
        />
      </div>
      <div>
        <label htmlFor="syllabus-text" className="font-medium">
          Or paste the text
        </label>
        <textarea
          id="syllabus-text"
          rows={8}
          value={text}
          disabled={busy}
          onChange={(event) => setText(event.target.value)}
          className="border-line bg-panel mt-2 w-full rounded-md border px-3 py-3"
        />
      </div>
      <p role="status" className={busy ? 'font-medium' : 'sr-only'}>
        {step}
      </p>
      <div role="alert">
        <FieldError id="syllabus-error" message={error} />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button type="button" disabled={busy} onClick={() => read(async () => text)} className={primary}>
          Read pasted text
        </button>
        <button type="button" disabled={busy} onClick={() => setRows([])} className={linkButton}>
          Add dates myself
        </button>
        <button type="button" onClick={onCancel} className={linkButton}>
          Cancel
        </button>
      </div>
    </div>
  )
}
