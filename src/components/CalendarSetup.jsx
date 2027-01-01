import { useState } from 'react'
import { DEFAULT_HOURS, checkHours } from '../lib/freeTime.js'
import { readCalendar } from '../lib/readCalendar.js'
import FieldError from './FieldError.jsx'

const inputClass = 'border-line bg-panel mt-2 w-full rounded-md border px-3 py-3'
const GAPS = [0, 5, 10, 15, 20, 30, 45, 60]

export default function CalendarSetup({
  saved,
  classes,
  minutes,
  submitLabel = 'Find open times',
  onReady,
  onRemove,
  onCancel,
  children,
}) {
  const [hours, setHours] = useState(saved?.hours ?? DEFAULT_HOURS)
  const [calendar, setCalendar] = useState(saved)
  const [fileName, setFileName] = useState('')
  const [reading, setReading] = useState(false)
  const [errors, setErrors] = useState({})

  async function handleFile(event) {
    const [file] = event.target.files
    // Clear the box so choosing the same file again still works.
    event.target.value = ''
    if (!file) return
    setErrors({})
    setReading(true)
    try {
      setCalendar(await readCalendar(file, new Date(), classes))
      setFileName(file.name)
    } catch (error) {
      setErrors({ file: error.message })
    }
    setReading(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const hoursError = checkHours(hours, minutes)
    const fileError = calendar ? '' : 'Choose your calendar file first.'
    setErrors({ file: fileError, hours: hoursError })
    if (fileError) document.getElementById('calendar-file')?.focus()
    else if (hoursError) document.getElementById('earliest')?.focus()
    else onReady({ ...calendar, hours })
  }

  const update = (field, value) => {
    setHours({ ...hours, [field]: value })
    setErrors({ ...errors, hours: '' })
  }
  const hoursProps = {
    'aria-invalid': Boolean(errors.hours),
    'aria-describedby': errors.hours ? 'hours-error' : undefined,
    className: inputClass,
  }

  let fileNote = 'Use an .ics file from Google, Outlook, or Apple, or the .zip Google gives you.'
  if (reading) fileNote = 'Reading your calendar…'
  else if (fileName && calendar.busy.length === 0)
    fileNote = `${fileName} has no busy times in the next 16 weeks. Check that it’s your class calendar.`
  else if (fileName) fileNote = `${fileName} is ready.`
  else if (saved) fileNote = 'Your calendar is saved. Choose a new file if your schedule changed.'

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <div>
        <div className="border-line has-focus-visible:outline-forest rounded-lg border border-dashed p-6 text-center has-focus-visible:outline-3 has-focus-visible:outline-offset-2">
          <label
            htmlFor="calendar-file"
            className="border-forest text-forest hover:bg-sage inline-block cursor-pointer rounded-md border px-5 py-3 font-medium"
          >
            Choose calendar file
          </label>
          <input
            id="calendar-file"
            type="file"
            accept=".ics,.zip,text/calendar,application/zip"
            disabled={reading}
            onChange={handleFile}
            aria-describedby="file-note"
            className="sr-only"
          />
          <p id="file-note" role="status" className="text-muted mt-3 text-sm break-words">
            {fileNote}
          </p>
        </div>
        <div role="alert">
          <FieldError id="file-error" message={errors.file} />
        </div>
      </div>

      <div>
        <div className="grid gap-4 sm:grid-cols-3">
          <div>
            <label htmlFor="earliest" className="font-medium">
              Earliest
            </label>
            <input
              {...hoursProps}
              id="earliest"
              type="time"
              value={hours.earliest}
              onChange={(event) => update('earliest', event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="latest" className="font-medium">
              Latest
            </label>
            <input
              {...hoursProps}
              id="latest"
              type="time"
              value={hours.latest}
              onChange={(event) => update('latest', event.target.value)}
            />
          </div>
          <div>
            <label htmlFor="gap" className="font-medium">
              Gap around events
            </label>
            <select
              {...hoursProps}
              id="gap"
              value={hours.gap}
              onChange={(event) => update('gap', Number(event.target.value))}
            >
              {GAPS.map((gap) => (
                <option key={gap} value={gap}>
                  {gap === 0 ? 'None' : `${gap} min`}
                </option>
              ))}
            </select>
          </div>
        </div>
        <div role="alert">
          <FieldError id="hours-error" message={errors.hours} />
        </div>
      </div>

      {children}

      <div className="flex flex-wrap items-center gap-x-6 gap-y-3">
        <button
          type="submit"
          disabled={reading}
          className="bg-forest hover:bg-forest-dark disabled:bg-muted rounded-md px-5 py-3 font-medium text-white"
        >
          {submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-forest rounded-md py-2 font-medium underline underline-offset-4"
        >
          Cancel
        </button>
        {saved && (
          <button
            type="button"
            onClick={onRemove}
            className="text-alert rounded-md py-2 font-medium underline underline-offset-4"
          >
            Remove my calendar
          </button>
        )}
      </div>
    </form>
  )
}
