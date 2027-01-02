import { useEffect, useRef, useState } from 'react'
import CalendarSetup from '../components/CalendarSetup.jsx'
import WeekCalendar from '../components/WeekCalendar.jsx'
import { describeEvent } from '../lib/calendar.js'
import { findOpenTimes, hasPassed, rankTimes } from '../lib/freeTime.js'
import { fromWall, rangesToWall, wallNow, zoneNote } from '../lib/timeZone.js'

const FIRST = 3
const MORE = 5
const linkButton = 'text-forest rounded-md py-2 font-medium underline underline-offset-4'

const dayName = (ms) =>
  new Date(ms).toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
const clock = (ms) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })

// Times here are in wall time for the schedule's time zone, until one is chosen.
function Results({ calendar, minutes, timeZone, onChoose, onSetup }) {
  const [now, setNow] = useState(() => wallNow(timeZone))
  const busy = rangesToWall(calendar.busy, timeZone)
  const [count, setCount] = useState(FIRST)
  const times = rankTimes(
    findOpenTimes({ busy, minutes, hours: calendar.hours, now }),
  )
  const shown = times.slice(0, count)

  function choose(start) {
    // If this page sat open too long, refresh the list instead of choosing a past time.
    const real = fromWall(start, timeZone)
    if (hasPassed(real)) setNow(wallNow(timeZone))
    else onChoose(real)
  }

  return (
    <>
      <WeekCalendar
        start={now}
        timeZone={timeZone}
        blocks={[
          ...busy.map(([start, end]) => ({
            id: `busy-${start}`,
            label: 'Busy',
            color: '#c9c5b6',
            textColor: '#24332b',
            start,
            end,
          })),
          ...shown.map(({ start, end }) => ({
            id: `open-${start}`,
            label: 'Open time',
            color: '#24523b',
            start,
            end,
            target: `choose-${start}`,
          })),
        ]}
        onSelect={(target) => document.getElementById(target)?.focus()}
      />
      {times.length === 0 ? (
        <p role="status" className="border-line bg-panel mt-6 rounded-md border px-4 py-3">
          No {minutes}-minute opening in the next 7 days. Try wider study hours, a smaller gap, or a
          shorter plan.
        </p>
      ) : (
        <ul className="mt-8 max-w-2xl space-y-2">
          {shown.map(({ start, end, reason }) => (
            <li
              key={start}
              className="bg-panel flex flex-wrap items-center justify-between gap-3 rounded-lg px-5 py-4"
            >
              <div>
                <p className="font-medium">{dayName(start)}</p>
                <p>
                  {clock(start)} to {clock(end)}
                </p>
                <p className="text-muted text-sm">{reason}</p>
              </div>
              <button
                type="button"
                id={`choose-${start}`}
                aria-label={`Choose ${dayName(start)}, ${clock(start)}`}
                onClick={() => choose(start)}
                className="border-forest text-forest hover:bg-sage rounded-md border px-5 py-2.5 font-medium"
              >
                Choose
              </button>
            </li>
          ))}
        </ul>
      )}
      <div className="mt-4 flex flex-wrap gap-x-8 gap-y-2">
        {times.length > count && (
          <button type="button" onClick={() => setCount(count + MORE)} className={linkButton}>
            Show more times
          </button>
        )}
        <button type="button" onClick={onSetup} className={linkButton}>
          Change calendar or hours
        </button>
      </div>
    </>
  )
}

export default function FindTimeScreen({
  plan,
  classes,
  timeZone,
  calendar,
  onCalendar,
  onChoose,
  onBack,
}) {
  const [setup, setSetup] = useState(!calendar)
  const heading = useRef(null)
  const zone = zoneNote(timeZone)

  // The plan can run longer than its session, so look for room for all of it.
  const start = new Date(0)
  const minutes = (describeEvent(plan, start).end - start) / 60_000

  useEffect(() => heading.current?.focus(), [setup])

  return (
    <div className={setup ? 'mx-auto max-w-2xl' : ''}>
      <h1 ref={heading} tabIndex={-1} className="font-heading text-4xl break-words outline-none">
        {setup ? 'Find time to study' : `Open times for ${plan.subject}`}
      </h1>
      <p className="text-muted mt-2 mb-8">
        {setup
          ? 'Add your calendar, and the app finds openings around it. Only your busy times are saved, not event names.'
          : `${minutes} minutes, in the next 7 days. ${zone && `Times are in ${zone}.`}`}
      </p>
      {setup ? (
        <CalendarSetup
          saved={calendar}
          classes={classes}
          minutes={minutes}
          onReady={(next) => {
            onCalendar(next)
            setSetup(false)
          }}
          onRemove={() => {
            onCalendar(null)
            onBack()
          }}
          onCancel={() => (calendar ? setSetup(false) : onBack())}
        />
      ) : (
        <>
          <Results
            calendar={calendar}
            minutes={minutes}
            timeZone={timeZone}
            onChoose={onChoose}
            onSetup={() => setSetup(true)}
          />
          <button type="button" onClick={onBack} className={`${linkButton} mt-4`}>
            Back to plan
          </button>
        </>
      )}
    </div>
  )
}
