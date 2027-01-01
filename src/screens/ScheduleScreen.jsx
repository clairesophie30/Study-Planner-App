import { useEffect, useRef, useState } from 'react'
import CalendarSetup from '../components/CalendarSetup.jsx'
import ClassForm from '../components/ClassForm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import ScheduleSettings from '../components/ScheduleSettings.jsx'
import WeekView from '../components/WeekView.jsx'
import { loadCalendar, removeCalendar, saveCalendar } from '../lib/calendarStorage.js'
import { COLORS, MAX_CLASSES, daysToExam, weeklyHours } from '../lib/classes.js'
import { DEFAULT_HOURS } from '../lib/freeTime.js'
import { buildWeek, hoursPlanned, weekIsOver } from '../lib/weekPlan.js'

const BUSY_COLOR = '#c9c5b6'
const RUN_COLOR = '#d08a3c'
const primary =
  'bg-forest hover:bg-forest-dark disabled:bg-muted rounded-md px-5 py-3 font-medium text-white'
const linkButton = 'text-forest rounded-md py-2 font-medium underline underline-offset-4'

const clock = (ms) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const shortDate = (date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const hoursText = (hours) => `${hours} ${hours === 1 ? 'hour' : 'hours'}`

function describeClass(course) {
  const days = daysToExam(course)
  const parts = [`${course.credits} ${course.credits === 1 ? 'credit' : 'credits'}`, course.difficulty]
  const text = parts.join(', ')
  if (days === null) return `${text}. No exam date`
  if (days < 0) return `${text}. Exam passed. Add the next date`
  return `${text}. Exam ${shortDate(new Date(`${course.examDate}T12:00`))}`
}

function ClassList({ classes, onAdd, onEdit, onBuild, onSettings }) {
  const total = classes.reduce((sum, course) => sum + weeklyHours(course), 0)
  return (
    <>
      <p className="text-muted mt-2">
        {classes.length === 0
          ? 'Add each class you want to study for. The app suggests weekly hours, then fits them around your calendar.'
          : `${hoursText(total)} a week`}
      </p>
      <ul className="mt-6 space-y-2">
        {classes.map((course, i) => (
          <li key={course.id}>
            <button
              type="button"
              onClick={() => onEdit(course)}
              className="bg-panel hover:bg-sage flex w-full items-center gap-4 rounded-lg px-5 py-4 text-left"
            >
              <span
                className="h-4 w-4 shrink-0 rounded-sm"
                style={{ backgroundColor: COLORS[i] }}
                aria-hidden="true"
              />
              <span className="min-w-0 flex-1">
                <span className="block font-medium break-words">{course.name}</span>{' '}
                <span className="text-muted block text-sm">{describeClass(course)}</span>
              </span>{' '}
              <span className="text-forest shrink-0 font-medium">{weeklyHours(course)} h</span>
            </button>
          </li>
        ))}
      </ul>
      {classes.length < MAX_CLASSES && (
        <button type="button" onClick={onAdd} className={`${linkButton} mt-3`}>
          Add a class
        </button>
      )}
      {classes.length > 0 && (
        <div className="mt-6 flex flex-wrap items-center gap-x-6 gap-y-3">
          <button type="button" onClick={onBuild} className={primary}>
            Build my schedule
          </button>
          <button type="button" onClick={onSettings} className={linkButton}>
            Calendar, limits, and runs
          </button>
        </div>
      )}
    </>
  )
}

function Week({ schedule, calendar, onClasses, onSettings, onBuild }) {
  const { classes, week, changed } = schedule
  const names = new Map(classes.map((course, i) => [course.id, { name: course.name, color: COLORS[i] }]))
  const sessions = week.sessions.filter((session) => names.has(session.classId))
  const planned = hoursPlanned({ sessions })
  const start = new Date(week.start)
  const today = new Date().toDateString()

  const items = [
    ...sessions.map((session) => ({ ...session, ...names.get(session.classId) })),
    ...week.runs.map(([from, to]) => ({ id: `run-${from}`, start: from, end: to, name: 'Run', color: RUN_COLOR })),
  ].sort((a, b) => a.start - b.start)
  const days = Array.from({ length: 7 }, (_, i) => {
    const date = new Date(start.getFullYear(), start.getMonth(), start.getDate() + i)
    return { date, items: items.filter((item) => new Date(item.start).toDateString() === date.toDateString()) }
  }).filter(({ date }) => date.toDateString() === today || date > new Date())

  const layers = [
    { label: 'Busy', color: BUSY_COLOR, times: calendar?.busy ?? [] },
    ...classes.map((course, i) => ({
      label: course.name,
      color: COLORS[i],
      times: sessions.filter((s) => s.classId === course.id).map((s) => [s.start, s.end]),
    })),
    ...(week.runs.length > 0 ? [{ label: 'Run', color: RUN_COLOR, times: week.runs }] : []),
  ]
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)

  return (
    <>
      <p className="text-muted mt-2">
        {shortDate(start)} to {shortDate(end)}, {hoursText(planned)} of study
      </p>

      {changed && (
        <div role="status" className="border-line bg-panel mt-5 rounded-md border px-4 py-3">
          <p>Something changed since this schedule was built.</p>
          <button type="button" onClick={onBuild} className={linkButton}>
            Update my schedule
          </button>
        </div>
      )}
      {sessions.length === 0 ? (
        <p role="status" className="border-line bg-panel mt-5 rounded-md border px-4 py-3">
          No study sessions fit in these 7 days. Try wider study hours, higher daily limits, or
          shorter sessions.
        </p>
      ) : (
        planned < week.hoursWanted - 1 && (
          <p className="border-line bg-panel mt-5 rounded-md border px-4 py-3">
            {planned} of {week.hoursWanted} suggested hours fit your week, shared fairly between your
            classes. That’s okay. Raise a daily limit only if you want more.
          </p>
        )
      )}
      {week.runs.length < week.runsWanted && (
        <p className="border-line bg-panel mt-3 rounded-md border px-4 py-3">
          Only {week.runs.length} of {week.runsWanted} runs fit this week.
        </p>
      )}

      <div className="mt-8">
        <WeekView
          layers={layers}
          hours={calendar?.hours ?? DEFAULT_HOURS}
          start={start}
          label="Your 7 days, showing busy times, study sessions, and runs"
        />
      </div>

      <div className="mt-8 space-y-6">
        {days.map(({ date, items: list }) => (
          <section key={date.getTime()}>
            <h2 className="font-heading text-xl">
              {date.toDateString() === today && 'Today, '}
              {date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </h2>
            {list.length === 0 ? (
              <p className="text-muted mt-2">
                {schedule.settings.dayLimits[date.getDay()] === 0 ? 'Day off' : 'Nothing planned'}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {list.map((item) => (
                  <li key={item.id} className="bg-panel flex items-center gap-4 rounded-lg px-5 py-3">
                    <span
                      className="h-4 w-4 shrink-0 rounded-sm"
                      style={{ backgroundColor: item.color }}
                      aria-hidden="true"
                    />
                    <span className="min-w-0">
                      <span className="block font-medium break-words">{item.name}</span>{' '}
                      <span className="text-muted block text-sm">
                        {clock(item.start)} to {clock(item.end)}
                      </span>
                    </span>
                  </li>
                ))}
              </ul>
            )}
          </section>
        ))}
      </div>

      <div className="border-stone mt-10 flex flex-wrap gap-x-8 gap-y-2 border-t pt-5">
        <button type="button" onClick={onClasses} className={linkButton}>
          My classes
        </button>
        <button type="button" onClick={onSettings} className={linkButton}>
          Calendar, limits, and runs
        </button>
      </div>
    </>
  )
}

const TITLES = { classes: 'My classes', settings: 'Plan around your week', week: 'My study schedule' }

export default function ScheduleScreen({ schedule, onChange }) {
  const { classes, settings, week } = schedule
  const [calendar, setCalendar] = useState(() => loadCalendar())
  const [view, setView] = useState(week && classes.length > 0 ? 'week' : 'classes')
  const [editing, setEditing] = useState(null)
  const [draftSettings, setDraftSettings] = useState(settings)
  const [confirming, setConfirming] = useState(false)
  const [saved, setSaved] = useState(true)
  const heading = useRef(null)

  function build(nextCalendar = calendar, nextSettings = settings) {
    if (!nextCalendar) return openSettings()
    onChange({
      ...schedule,
      settings: nextSettings,
      changed: false,
      week: buildWeek({
        classes,
        settings: nextSettings,
        busy: nextCalendar.busy,
        hours: nextCalendar.hours,
      }),
    })
    setView('week')
  }

  function openSettings() {
    setDraftSettings(settings)
    setView('settings')
  }

  // Start a fresh week when the old one has ended.
  const expired = view === 'week' && week !== null && weekIsOver(week)
  useEffect(() => {
    // eslint-disable-next-line react-hooks/set-state-in-effect
    if (expired) build()
    // Only when a week runs out.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [expired])

  const editingId = editing?.id
  useEffect(() => {
    heading.current?.focus()
    window.scrollTo(0, 0)
  }, [view, editingId])

  const changeClasses = (next) => {
    onChange({ ...schedule, classes: next, changed: week !== null })
    setEditing(null)
  }

  function saveClass(value) {
    if (editing.id !== 'new') {
      return changeClasses(classes.map((c) => (c.id === editing.id ? { ...value, id: c.id } : c)))
    }
    changeClasses([...classes, { ...value, id: crypto.randomUUID() }])
  }

  const course = classes.find((item) => item.id === editingId)
  const title = editing ? (course ? 'Edit class' : 'Add a class') : TITLES[view]

  return (
    <>
      <h1 ref={heading} tabIndex={-1} className="font-heading text-4xl outline-none">
        {title}
      </h1>

      {editing && (
        <div className="mt-8">
          <ClassForm
            key={editing.id}
            course={course}
            onSave={saveClass}
            onCancel={() => setEditing(null)}
            onDelete={course ? () => setConfirming(true) : null}
          />
        </div>
      )}

      {!editing && view === 'classes' && (
        <ClassList
          classes={classes}
          onAdd={() => setEditing({ id: 'new' })}
          onEdit={setEditing}
          onBuild={() => build()}
          onSettings={openSettings}
        />
      )}

      {!editing && view === 'settings' && (
        <>
          <p className="text-muted mt-2 mb-8">
            Your calendar is read in this browser and never uploaded. Only your busy times are saved,
            not event names.
          </p>
          <CalendarSetup
            saved={calendar}
            minutes={draftSettings.sessionMinutes}
            submitLabel="Build my schedule"
            onReady={(next) => {
              setCalendar(next)
              setSaved(saveCalendar(next))
              build(next, draftSettings)
            }}
            onRemove={() => {
              removeCalendar()
              setCalendar(null)
              setView('classes')
            }}
            onCancel={() => setView(week ? 'week' : 'classes')}
          >
            <ScheduleSettings settings={draftSettings} onChange={setDraftSettings} />
          </CalendarSetup>
        </>
      )}

      {!editing && view === 'week' && week && !expired && (
        <>
          {!saved && (
            <p role="alert" className="border-alert bg-panel mt-5 rounded-md border px-4 py-3">
              This browser isn’t saving your calendar. You’ll need to choose the file again next time.
            </p>
          )}
          <Week
            schedule={schedule}
            calendar={calendar}
            onClasses={() => setView('classes')}
            onSettings={openSettings}
            onBuild={() => build()}
          />
        </>
      )}

      {confirming && (
        <ConfirmDialog
          title="Delete this class?"
          confirmLabel="Delete class"
          onConfirm={() => {
            setConfirming(false)
            changeClasses(classes.filter((item) => item.id !== editing.id))
          }}
          onCancel={() => setConfirming(false)}
        >
          {course?.name} and its study sessions will be removed from your schedule.
        </ConfirmDialog>
      )}
    </>
  )
}
