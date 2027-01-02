import { useState } from 'react'
import { DEFAULT_HOURS, checkHours } from '../lib/freeTime.js'
import { readCalendar, readCalendarLink } from '../lib/readCalendar.js'
import FieldError from './FieldError.jsx'

const inputClass = 'border-line bg-panel mt-2 w-full rounded-md border px-3 py-3'
const GAPS = [0, 5, 10, 15, 20, 30, 45, 60]

export default function CalendarSetup({
  saved,
  classes,
  minutes,
  submitLabel = 'Find open times',
  onRead,
  onReady,
  onRemove,
  onCancel,
  children,
}) {
  const [hours, setHours] = useState(saved?.hours ?? DEFAULT_HOURS)
  const [calendar, setCalendar] = useState(saved)
  const [fileName, setFileName] = useState('')
  const [reading, setReading] = useState(false)
  const [link, setLink] = useState('')
  const [changingLink, setChangingLink] = useState(!saved?.link)
  const [errors, setErrors] = useState({})

  function accept(next) {
    setCalendar(next)
    onRead?.(next)
  }

  async function handleFile(event) {
    const [file] = event.target.files
    // Clear the box so choosing the same file again still works.
    event.target.value = ''
    if (!file) return
    setErrors({})
    setReading(true)
    try {
      accept({ ...(await readCalendar(file, new Date(), classes)), link: null, checkedAt: null })
      setFileName(file.name)
      setChangingLink(true)
    } catch (error) {
      setErrors({ file: error.message })
    }
    setReading(false)
  }

  async function connect() {
    const url = link.trim()
    if (!url) {
      setErrors({ link: 'Paste your calendar link first.' })
      document.getElementById('calendar-link')?.focus()
      return
    }
    setErrors({})
    setReading(true)
    try {
      accept({ ...(await readCalendarLink(url, { classes })), link: url, checkedAt: Date.now() })
      setLink('')
      setFileName('')
      setChangingLink(false)
    } catch (error) {
      setErrors({ link: error.message })
    }
    setReading(false)
  }

  function handleSubmit(event) {
    event.preventDefault()
    const hoursError = checkHours(hours, minutes)
    const fileError = calendar ? '' : 'Connect a calendar or choose a file first.'
    setErrors({ file: fileError, hours: hoursError })
    if (fileError) document.getElementById(changingLink ? 'calendar-link' : 'calendar-file')?.focus()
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
  else if (calendar?.link) fileNote = 'You don’t need a file while your calendar is connected.'
  else if (saved) fileNote = 'Your calendar is saved. Choose a new file if your schedule changed.'

  return (
    <form onSubmit={handleSubmit} noValidate className="space-y-6">
      <section aria-labelledby="live-heading" className="bg-panel rounded-lg p-5 sm:p-6">
        <h2 id="live-heading" className="font-heading text-xl">
          Live Google Calendar
        </h2>
        {calendar?.link && !changingLink ? (
          <>
            <p role="status" className="mt-2">
              Connected. Your schedule checks for changes whenever you open it.
            </p>
            <button
              type="button"
              onClick={() => setChangingLink(true)}
              className="text-forest mt-2 rounded-md py-2 font-medium underline underline-offset-4"
            >
              Use a different link
            </button>
          </>
        ) : (
          <>
            <label htmlFor="calendar-link" className="mt-3 block font-medium">
              Secret address in iCal format
            </label>
            <div className="mt-2 flex flex-wrap gap-3">
              <input
                id="calendar-link"
                type="url"
                autoComplete="off"
                spellCheck={false}
                placeholder="https://calendar.google.com/calendar/ical/…/basic.ics"
                value={link}
                disabled={reading}
                onChange={(event) => {
                  setLink(event.target.value)
                  setErrors({ ...errors, link: '' })
                }}
                aria-invalid={Boolean(errors.link)}
                aria-describedby={errors.link ? 'link-error' : undefined}
                className={`bg-panel min-w-0 flex-1 basis-60 rounded-md border px-3 py-3 ${errors.link ? 'border-alert' : 'border-line'}`}
              />
              <button
                type="button"
                disabled={reading}
                onClick={connect}
                className="border-forest text-forest hover:bg-sage rounded-md border px-5 py-3 font-medium"
              >
                {reading ? 'Checking…' : 'Connect'}
              </button>
            </div>
            <div role="alert">
              <FieldError id="link-error" message={errors.link} />
            </div>
            <details className="mt-3">
              <summary className="text-forest cursor-pointer font-medium">Where do I find this?</summary>
              <ol className="mt-2 list-decimal space-y-1 pl-5">
                <li>On a computer, open Google Calendar and go to Settings.</li>
                <li>Under “Settings for my calendars,” choose your calendar.</li>
                <li>Scroll to “Integrate calendar.”</li>
                <li>Copy the “Secret address in iCal format” and paste it here.</li>
              </ol>
            </details>
            <p className="text-muted mt-3 text-sm">
              Treat this link like a password. Your calendar passes through this app’s server, which
              doesn’t save it. The link stays in this browser.
            </p>
          </>
        )}
      </section>

      <div>
        <p className="mb-2 font-medium">Or use a file, which never leaves this browser</p>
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
