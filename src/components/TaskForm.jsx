import { useState } from 'react'
import { SIZES } from '../../functions/shared/rules.js'
import { checkTask } from '../lib/plan.js'
import FieldError from './FieldError.jsx'

const inputClass = 'mt-2 w-full rounded-md border bg-panel px-3 py-3'
const secondary =
  'border-forest text-forest hover:bg-sage rounded-md border px-4 py-2 font-medium disabled:border-stone disabled:text-muted disabled:hover:bg-transparent'

// The draft is kept by the plan screen, so it survives a switch between phone and desktop layouts.
export default function TaskForm({ draft, onDraft, onSave, onCancel, move, onDelete }) {
  const [errors, setErrors] = useState({})
  const isNew = draft.id === null

  function update(field, value) {
    onDraft({ ...draft, [field]: value })
    setErrors((current) => ({ ...current, [field]: undefined }))
  }

  function handleSubmit(event) {
    event.preventDefault()
    const result = checkTask(draft)
    setErrors(result.errors)
    if (result.ok) return onSave(result.value)
    document.getElementById(`task-${Object.keys(result.errors)[0]}`)?.focus()
  }

  const fieldProps = (field, hint) => ({
    id: `task-${field}`,
    value: draft[field],
    onChange: (event) => update(field, event.target.value),
    'aria-invalid': Boolean(errors[field]),
    'aria-describedby': errors[field] ? `task-${field}-error` : hint,
    className: `${inputClass} ${errors[field] ? 'border-alert' : 'border-line'}`,
  })

  return (
    <form
      onSubmit={handleSubmit}
      noValidate
      aria-label={isNew ? 'Add task' : 'Edit task'}
      className="bg-panel space-y-5 rounded-lg p-5 sm:p-6"
    >
      <h2 className="font-heading text-2xl">{isNew ? 'Add a task' : 'Edit task'}</h2>

      <div>
        <label htmlFor="task-title" className="font-medium">
          Task name
        </label>
        <input {...fieldProps('title')} autoFocus maxLength={120} />
        <FieldError id="task-title-error" message={errors.title} />
      </div>

      <div>
        <label htmlFor="task-steps" className="font-medium">
          Steps
        </label>
        <textarea {...fieldProps('steps', 'task-steps-hint')} rows={5} maxLength={2000} />
        <p id="task-steps-hint" className="text-muted mt-1 text-sm">
          Put each step on its own line.
        </p>
        <FieldError id="task-steps-error" message={errors.steps} />
      </div>

      <div>
        <label htmlFor="task-doneWhen" className="font-medium">
          Done when (optional)
        </label>
        <textarea {...fieldProps('doneWhen')} rows={2} maxLength={400} />
      </div>

      <fieldset>
        <legend className="font-medium">Size</legend>
        <div className="mt-2 grid grid-cols-3 gap-2">
          {SIZES.map((size) => (
            <label
              key={size}
              className="border-forest text-forest has-checked:bg-forest has-focus-visible:outline-forest hover:bg-sage cursor-pointer rounded-md border py-3 text-center capitalize has-checked:text-white has-focus-visible:outline-3 has-focus-visible:outline-offset-2"
            >
              <input
                type="radio"
                name="task-size"
                value={size}
                checked={draft.size === size}
                onChange={() => update('size', size)}
                className="sr-only"
              />
              {size}
            </label>
          ))}
        </div>
      </fieldset>

      <div>
        <label htmlFor="task-minutes" className="font-medium">
          Exact minutes (optional)
        </label>
        <input {...fieldProps('minutes', 'task-minutes-hint')} type="number" inputMode="numeric" min={5} max={240} />
        <p id="task-minutes-hint" className="text-muted mt-1 text-sm">
          Leave this blank to let the size set the time.
        </p>
        <FieldError id="task-minutes-error" message={errors.minutes} />
      </div>

      <div className="flex flex-wrap gap-3">
        <button
          type="submit"
          className="bg-forest hover:bg-forest-dark rounded-md px-5 py-3 font-medium text-white"
        >
          {isNew ? 'Add task' : 'Save changes'}
        </button>
        <button type="button" onClick={onCancel} className={secondary}>
          Cancel
        </button>
      </div>

      {!isNew && (
        <div className="border-stone flex flex-wrap gap-3 border-t pt-5">
          <button type="button" disabled={!move.canUp} onClick={() => move.go(-1)} className={secondary}>
            Move up
          </button>
          <button type="button" disabled={!move.canDown} onClick={() => move.go(1)} className={secondary}>
            Move down
          </button>
          {onDelete && (
            <button
              type="button"
              onClick={onDelete}
              className="text-alert rounded-md px-4 py-2 font-medium underline underline-offset-4"
            >
              Delete task
            </button>
          )}
        </div>
      )}
    </form>
  )
}
