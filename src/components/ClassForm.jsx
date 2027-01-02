import { useState } from 'react'
import { CONFIDENCES, DIFFICULTIES, checkClass, suggestedHours } from '../lib/classes.js'
import ChoiceRow from './ChoiceRow.jsx'
import FieldError from './FieldError.jsx'

const BLANK = { name: '', credits: '4', examDate: '', difficulty: 'medium', confidence: 'medium', hours: '' }

function describeSyllabus({ syllabus = [] }) {
  if (!syllabus?.length) return 'Add it to fill in your exams, due dates, and weekly topics.'
  const count = (type, one, many) => {
    const total = syllabus.filter((item) => item.type === type).length
    return `${total} ${total === 1 ? one : many}`
  }
  return [
    count('exam', 'exam', 'exams'),
    count('assignment', 'assignment', 'assignments'),
    count('topic', 'weekly topic', 'weekly topics'),
  ].join(', ')
}

export default function ClassForm({ course, onSave, onCancel, onDelete, onSyllabus }) {
  const [draft, setDraft] = useState(() =>
    course ? { ...course, examDate: course.examDate ?? '', hours: course.hours ?? '' } : BLANK,
  )
  const [errors, setErrors] = useState({})
  const checked = checkClass({ ...draft, hours: '' })
  const suggestion = checked.errors.credits ? null : suggestedHours({ ...checked.value, syllabus: course?.syllabus })

  function update(field, value) {
    setDraft({ ...draft, [field]: value })
    setErrors({ ...errors, [field]: undefined })
  }

  function handleSubmit(event) {
    event.preventDefault()
    const result = checkClass(draft)
    setErrors(result.errors)
    if (result.ok) return onSave(result.value)
    document.getElementById(`class-${Object.keys(result.errors)[0]}`)?.focus()
  }

  const fieldProps = (field) => ({
    id: `class-${field}`,
    value: draft[field],
    onChange: (event) => update(field, event.target.value),
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `class-${field}-error` : undefined,
    className: `bg-panel mt-2 w-full rounded-md border px-3 py-3 ${errors[field] ? 'border-alert' : 'border-line'}`,
  })

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <label htmlFor="class-name" className="font-medium">
          Class name
        </label>
        <input {...fieldProps('name')} maxLength={80} />
        <FieldError id="class-name-error" message={errors.name} />
      </div>
      <div className="grid grid-cols-[1fr_2fr] gap-4">
        <div>
          <label htmlFor="class-credits" className="font-medium">
            Credits
          </label>
          <input {...fieldProps('credits')} type="number" inputMode="numeric" min={1} max={12} />
          <FieldError id="class-credits-error" message={errors.credits} />
        </div>
        <div>
          <label htmlFor="class-examDate" className="font-medium">
            Next exam (optional)
          </label>
          <input {...fieldProps('examDate')} type="date" />
        </div>
      </div>
      <section className="bg-panel rounded-lg p-5">
        <h2 className="font-heading text-xl">Syllabus</h2>
        {course ? (
          <>
            <p className="mt-1">{describeSyllabus(course)}</p>
            <button
              type="button"
              onClick={onSyllabus}
              className="border-forest text-forest hover:bg-sage mt-3 rounded-md border px-4 py-2 font-medium"
            >
              {course.syllabus?.length ? 'Check or change dates' : 'Add syllabus'}
            </button>
          </>
        ) : (
          <p className="text-muted mt-1">Save this class, then open it again to add its syllabus.</p>
        )}
      </section>
      <ChoiceRow
        legend="Difficulty"
        name="difficulty"
        options={DIFFICULTIES}
        value={draft.difficulty}
        onChange={(value) => update('difficulty', value)}
      />
      <ChoiceRow
        legend="How confident are you?"
        name="confidence"
        options={CONFIDENCES}
        value={draft.confidence}
        onChange={(value) => update('confidence', value)}
      />
      <div>
        <label htmlFor="class-hours" className="font-medium">
          Hours a week, including homework
        </label>
        <input
          {...fieldProps('hours')}
          type="number"
          inputMode="decimal"
          min={0.5}
          max={40}
          step={0.5}
          placeholder={suggestion === null ? '' : String(suggestion)}
        />
        {suggestion !== null && (
          <p className="text-muted mt-1 text-sm">
            Suggested: {suggestion}. Leave this blank to use the suggestion.
          </p>
        )}
        <FieldError id="class-hours-error" message={errors.hours} />
      </div>
      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          className="bg-forest hover:bg-forest-dark rounded-md px-5 py-3 font-medium text-white"
        >
          Save class
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-forest rounded-md py-2 font-medium underline underline-offset-4"
        >
          Cancel
        </button>
        {onDelete && (
          <button
            type="button"
            onClick={onDelete}
            className="text-alert rounded-md py-2 font-medium underline underline-offset-4"
          >
            Delete class
          </button>
        )}
      </div>
    </form>
  )
}
