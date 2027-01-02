import { useState } from 'react'
import {
  calendarFile,
  calendarFileName,
  checkStart,
  downloadFile,
  googleCalendarUrl,
  nextHour,
  toInputs,
} from '../lib/calendar.js'
import { zoneNote } from '../lib/timeZone.js'
import Dialog from './Dialog.jsx'
import FieldError from './FieldError.jsx'

const inputClass = 'mt-2 w-full rounded-md border bg-panel px-3 py-3'
const secondary = 'border-forest text-forest hover:bg-sage rounded-md border px-5 py-3 font-medium'

export default function CalendarDialog({ plan, timeZone, onSchedule, onCancel }) {
  const [session] = plan.sessions
  const [when, setWhen] = useState(() => {
    const planned = session.startsAt ? new Date(session.startsAt) : null
    return toInputs(planned && planned > new Date() ? planned : nextHour(), timeZone)
  })
  const [error, setError] = useState('')

  function update(field, value) {
    setWhen({ ...when, [field]: value })
    setError('')
  }

  // Both choices check the time, hand the event over, and save the time on the plan.
  function schedule(send) {
    const result = checkStart(when, new Date(), timeZone)
    if (result.error) {
      setError(result.error)
      document.getElementById('start-date')?.focus()
      return
    }
    const eventId = session.eventId ?? crypto.randomUUID()
    send(result.start, eventId)
    onSchedule(result.start, eventId)
  }

  const inputProps = {
    'aria-invalid': Boolean(error),
    'aria-describedby': error ? 'start-error' : undefined,
    className: `${inputClass} ${error ? 'border-alert' : 'border-line'}`,
  }

  return (
    <Dialog title="When will you study?" onCancel={onCancel}>
      <p className="text-muted mt-2">This adds one {session.minutes}-minute event with your task list.
        {zoneNote(timeZone) && ` Times are in ${zoneNote(timeZone)}.`}
      </p>
      <div className="mt-5 grid gap-4 sm:grid-cols-2">
        <div>
          <label htmlFor="start-date" className="font-medium">
            Date
          </label>
          <input
            {...inputProps}
            id="start-date"
            type="date"
            min={toInputs(new Date(), timeZone).date}
            value={when.date}
            onChange={(event) => update('date', event.target.value)}
          />
        </div>
        <div>
          <label htmlFor="start-time" className="font-medium">
            Start time
          </label>
          <input
            {...inputProps}
            id="start-time"
            type="time"
            value={when.time}
            onChange={(event) => update('time', event.target.value)}
          />
        </div>
      </div>
      <div role="alert">
        <FieldError id="start-error" message={error} />
      </div>

      <div className="mt-6 grid gap-3">
        <button
          type="button"
          onClick={() =>
            schedule((start) => window.open(googleCalendarUrl(plan, start, timeZone), '_blank', 'noopener'))
          }
          className="bg-forest hover:bg-forest-dark rounded-md px-5 py-3 font-medium text-white"
        >
          Open in Google Calendar
        </button>
        <button
          type="button"
          onClick={() =>
            schedule((start, eventId) =>
              downloadFile(calendarFileName(plan.subject), calendarFile(plan, start, eventId, new Date(), timeZone)),
            )
          }
          className={secondary}
        >
          Download for Apple or Outlook
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="text-forest rounded-md py-2 font-medium underline underline-offset-4"
        >
          Cancel
        </button>
      </div>
      <p className="text-muted mt-3 text-sm">
        If you edit the plan later, the event won’t change by itself.
      </p>
    </Dialog>
  )
}
