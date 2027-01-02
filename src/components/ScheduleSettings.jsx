import { US_ZONES, computerZone, zoneName, zoneNote } from '../lib/timeZone.js'
import { RUN_LENGTHS, SESSION_LENGTHS } from '../lib/weekPlan.js'

const DAYS = ['Sunday', 'Monday', 'Tuesday', 'Wednesday', 'Thursday', 'Friday', 'Saturday']
const selectClass = 'border-line bg-panel mt-2 w-full rounded-md border px-3 py-3'

function Select({ id, label, value, onChange, options }) {
  return (
    <div>
      <label htmlFor={id} className="font-medium">
        {label}
      </label>
      <select
        id={id}
        value={value}
        onChange={(event) => onChange(event.target.value)}
        className={selectClass}
      >
        {options.map(([option, text]) => (
          <option key={option} value={option}>
            {text}
          </option>
        ))}
      </select>
    </div>
  )
}

const LIMITS = [
  ['auto', 'Automatic'],
  [0, 'Day off'],
  ...[1, 2, 3, 4, 5, 6].map((hours) => [hours, `${hours} ${hours === 1 ? 'hour' : 'hours'}`]),
]

const plainName = (zone) => zone.replaceAll('_', ' ')
const otherZones = () => {
  const common = new Set(US_ZONES.map(([zone]) => zone))
  return Intl.supportedValuesOf('timeZone').filter((zone) => !common.has(zone))
}

export default function ScheduleSettings({ settings, calendarZone, onChange }) {
  const mismatch = !settings.timeZone && zoneNote(calendarZone)
  const update = (field, value) => onChange({ ...settings, [field]: value })
  return (
    <>
      {mismatch && (
        <div role="status" className="bg-sage rounded-md px-5 py-4">
          <p>
            Your calendar is set to {mismatch}, but this computer is on {zoneName(computerZone())}.
            Where will you be that week?
          </p>
          <button
            type="button"
            onClick={() => update('timeZone', calendarZone)}
            className="text-forest rounded-md py-2 font-medium underline underline-offset-4"
          >
            Use {mismatch}
          </button>
        </div>
      )}
      <div>
        <label htmlFor="time-zone" className="font-medium">
          Time zone
        </label>
        <select
          id="time-zone"
          value={settings.timeZone ?? ''}
          onChange={(event) => update('timeZone', event.target.value || null)}
          className={selectClass}
        >
          <option value="">Same as this computer ({plainName(computerZone())})</option>
          <optgroup label="United States">
            {US_ZONES.map(([zone, name]) => (
              <option key={zone} value={zone}>
                {name}
              </option>
            ))}
          </optgroup>
          <optgroup label="Everywhere else">
            {otherZones().map((zone) => (
              <option key={zone} value={zone}>
                {plainName(zone)}
              </option>
            ))}
          </optgroup>
        </select>
        <p className="text-muted mt-1 text-sm">
          Choose where you’ll be that week. Your study hours and schedule will use its clock.
        </p>
      </div>
      <fieldset>
        <legend className="font-heading text-xl">Most study time each day</legend>
        <p className="text-muted mt-1 text-sm">
          Automatic gives busy days 1 or 2 hours and lighter days 3.
        </p>
        <div className="mt-3 grid grid-cols-2 gap-4 sm:grid-cols-4">
          {DAYS.map((day, i) => (
            <Select
              key={day}
              id={`limit-${i}`}
              label={day}
              value={settings.dayLimits[i]}
              options={LIMITS}
              onChange={(value) =>
                update(
                  'dayLimits',
                  settings.dayLimits.map((limit, j) =>
                    j === i ? (value === 'auto' ? value : Number(value)) : limit,
                  ),
                )
              }
            />
          ))}
        </div>
      </fieldset>
      <div className="grid gap-4 sm:grid-cols-3">
        <Select
          id="session-minutes"
          label="Session length"
          value={settings.sessionMinutes}
          options={SESSION_LENGTHS.map((minutes) => [minutes, `${minutes} min`])}
          onChange={(value) => update('sessionMinutes', Number(value))}
        />
        <Select
          id="runs"
          label="Runs a week"
          value={settings.runs}
          options={[0, 1, 2, 3, 4, 5].map((count) => [count, count === 0 ? 'None' : count])}
          onChange={(value) => update('runs', Number(value))}
        />
        {settings.runs > 0 && (
          <Select
            id="run-minutes"
            label="Time for each run"
            value={settings.runMinutes}
            options={RUN_LENGTHS.map((minutes) => [minutes, `${minutes} min`])}
            onChange={(value) => update('runMinutes', Number(value))}
          />
        )}
      </div>
    </>
  )
}
