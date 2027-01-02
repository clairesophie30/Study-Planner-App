import { useEffect, useRef, useState } from 'react'
import CalendarSetup from '../components/CalendarSetup.jsx'
import ClassForm from '../components/ClassForm.jsx'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import SyllabusImport from '../components/SyllabusImport.jsx'
import ScheduleSettings from '../components/ScheduleSettings.jsx'
import WeekCalendar from '../components/WeekCalendar.jsx'
import { subtractTimes, weekDays } from '../lib/calendarBlocks.js'
import { COLORS, MAX_CLASSES, daysToExam, weeklyHours } from '../lib/classes.js'
import { rangesToWall, toWall, wallNow, weekFromWall, weekToWall, zoneNote } from '../lib/timeZone.js'
import { fromDateText } from '../lib/dates.js'
import { nextExam } from '../lib/syllabus.js'
import { sessionStatus, splitStarted } from '../lib/sessions.js'
import { buildWeek, hoursPlanned, weekIsOver } from '../lib/weekPlan.js'

const BUSY_COLOR = '#c9c5b6'
const RUN_COLOR = '#9a5b14'
const primary =
  'bg-forest hover:bg-forest-dark disabled:bg-muted rounded-md px-5 py-3 font-medium text-white'
const linkButton = 'text-forest rounded-md py-2 font-medium underline underline-offset-4'

const clock = (ms) =>
  new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const dayTime = (date) =>
  date.toLocaleString(undefined, { weekday: 'long', hour: 'numeric', minute: '2-digit' })
const shortDate = (date) => date.toLocaleDateString(undefined, { month: 'short', day: 'numeric' })
const hoursText = (hours) => `${hours} ${hours === 1 ? 'hour' : 'hours'}`

function describeClass(course, now) {
  const days = daysToExam(course, now)
  const exam = nextExam(course, now)
  const parts = [`${course.credits} ${course.credits === 1 ? 'credit' : 'credits'}`, course.difficulty]
  const text = parts.join(', ')
  if (days === null) return `${text}. No exam date`
  if (days < 0) return `${text}. Exam passed. Add the next date`
  return `${text}. ${exam.title} ${shortDate(fromDateText(exam.date))}`
}

function ClassList({ classes, now, onAdd, onEdit, onBuild, onSettings }) {
  const total = classes.reduce((sum, course) => sum + weeklyHours(course, now), 0)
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
                <span className="text-muted block text-sm">{describeClass(course, now)}</span>
              </span>{' '}
              <span className="text-forest shrink-0 font-medium">{weeklyHours(course, now)} h</span>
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

// Everything here is in wall time for the schedule's time zone.
function Week({ schedule, calendar, live, onOpen, onDismiss, onClasses, onSettings, onBuild }) {
  const { classes, changed } = schedule
  const { timeZone } = schedule.settings
  const week = weekToWall(schedule.week, timeZone)
  const now = wallNow(timeZone)
  const zone = zoneNote(timeZone)
  const names = new Map(classes.map((course, i) => [course.id, { name: course.name, color: COLORS[i] }]))
  const sessions = week.sessions.filter((session) => names.has(session.classId))
  const planned = hoursPlanned({ sessions })
  const finished = hoursPlanned({ sessions: sessions.filter(({ done }) => done) })
  const start = new Date(week.start)
  const today = now.toDateString()

  const items = [
    ...sessions.map((session) => ({ ...session, ...names.get(session.classId) })),
    ...week.runs.map(([from, to]) => ({ id: `run-${from}`, start: from, end: to, name: 'Run', color: RUN_COLOR })),
  ].sort((a, b) => a.start - b.start)
  const allDays = weekDays(start)
  const itemsOn = (date) =>
    items.filter((item) => new Date(item.start).toDateString() === date.toDateString())
  const days = allDays
    .map((date) => ({ date, items: itemsOn(date) }))
    .filter(({ date }) => date.toDateString() === today || date > now)
  const isOff = (date) => schedule.settings.dayLimits[date.getDay()] === 0
  const hoursOn = (date) =>
    hoursPlanned({ sessions: sessions.filter((s) => new Date(s.start).toDateString() === date.toDateString()) })

  const classTimes = rangesToWall(calendar?.classTimes ?? [], timeZone).filter(([, , id]) =>
    names.has(id),
  )
  const blocks = [
    ...subtractTimes(rangesToWall(calendar?.busy ?? [], timeZone), classTimes).map(([from, to]) => ({
      id: `busy-${from}`,
      label: 'Busy',
      color: BUSY_COLOR,
      textColor: '#24332b',
      start: from,
      end: to,
    })),
    ...classTimes.map(([from, to, id]) => ({
      id: `class-${id}-${from}`,
      label: names.get(id).name,
      kind: 'Class',
      color: names.get(id).color,
      light: true,
      start: from,
      end: to,
    })),
    ...items.map((item) => ({
      id: item.id,
      label: item.done ? `✓ ${item.name}` : item.name,
      color: item.color,
      light: item.done,
      start: item.start,
      end: item.end,
      target: item.classId ? item.id : null,
    })),
  ]
  const notices = (schedule.notices ?? [])
    .filter(({ classId }) => classId === null || names.has(classId))
    .map(({ classId, from, to }) => ({
      name: classId === null ? 'Run' : names.get(classId).name,
      from: toWall(from, timeZone),
      to: to === null ? null : toWall(to, timeZone),
    }))
  const end = new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6)

  return (
    <>
      <p className="text-muted mt-2">
        {shortDate(start)} to {shortDate(end)}, {finished} of {hoursText(planned)} done
      </p>
      {zone && <p className="text-muted">Times are in {zone}.</p>}

      {calendar?.link && (
        <p role="status" className="text-muted mt-1">
          {live.checking && 'Checking your calendar…'}
          {!live.checking && live.error && `${live.error} Showing your last saved schedule.`}
          {!live.checking && !live.error && calendar.checkedAt && (
            <>Calendar checked at {clock(toWall(calendar.checkedAt, timeZone))}.</>
          )}{' '}
          {!live.checking && (
            <button
              type="button"
              onClick={live.check}
              className="text-forest rounded font-medium underline underline-offset-4"
            >
              Check now
            </button>
          )}
        </p>
      )}

      {notices.length > 0 && (
        <div role="status" className="bg-sage mt-5 rounded-md px-5 py-4">
          <p className="font-medium">Your calendar changed, so your schedule did too</p>
          <ul className="mt-2 space-y-1">
            {notices.map(({ name, from, to }) => (
              <li key={`${name}-${from}`}>
                {to === null
                  ? `${name} on ${dayTime(from)} was removed. There was no other opening this week.`
                  : `${name} moved from ${dayTime(from)} to ${dayTime(to)}.`}
              </li>
            ))}
          </ul>
          <button type="button" onClick={onDismiss} className={`${linkButton} mt-1`}>
            Got it
          </button>
        </div>
      )}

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
        <WeekCalendar
          start={start}
          timeZone={timeZone}
          blocks={blocks}
          dayNote={(date) => (isOff(date) ? 'Off' : `${hoursOn(date)} h`)}
          emptyNote={(date) => (isOff(date) && itemsOn(date).length === 0 ? 'Day off' : '')}
          onSelect={onOpen}
        />
      </div>

      <div className="mt-10 max-w-2xl space-y-6">
        {days.map(({ date, items: list }) => (
          <section key={date.getTime()}>
            <h2 className="font-heading text-xl">
              {date.toDateString() === today && 'Today, '}
              {date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })}
            </h2>
            {list.length === 0 ? (
              <p className="text-muted mt-2">
                {isOff(date) ? 'Day off' : 'Nothing planned'}
              </p>
            ) : (
              <ul className="mt-2 space-y-2">
                {list.map((item) => {
                  const status = item.classId ? sessionStatus(item) : ''
                  const content = (
                    <>
                      <span
                        className="h-4 w-4 shrink-0 rounded-sm"
                        style={{ backgroundColor: item.color }}
                        aria-hidden="true"
                      />
                      <span className="min-w-0 flex-1">
                        <span className="block font-medium break-words">{item.name}</span>{' '}
                        <span className="text-muted block text-sm">
                          {clock(item.start)} to {clock(item.end)}
                        </span>
                        {item.goal && <span className="block text-sm break-words">{item.goal}</span>}
                      </span>{' '}
                      {item.classId && (
                        <span className="text-forest shrink-0 text-sm font-medium">
                          {item.done && '✓ '}
                          {status || 'Open'}
                        </span>
                      )}
                    </>
                  )
                  const look = 'flex w-full items-center gap-4 rounded-lg px-5 py-3 text-left'
                  return (
                    <li key={item.id}>
                      {item.classId ? (
                        <button
                          type="button"
                          onClick={() => onOpen(item.id)}
                          className={`${look} hover:bg-sage ${item.done ? 'bg-sage' : 'bg-panel'}`}
                        >
                          {content}
                        </button>
                      ) : (
                        <div className={`${look} bg-panel`}>{content}</div>
                      )}
                    </li>
                  )
                })}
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

export default function ScheduleScreen({ schedule, calendar, live, onCalendar, onChange, onOpen }) {
  const { classes, settings, week } = schedule
  const [view, setView] = useState(week && classes.length > 0 ? 'week' : 'classes')
  const [editing, setEditing] = useState(null)
  const [draftSettings, setDraftSettings] = useState(settings)
  const [calendarZone, setCalendarZone] = useState(calendar?.calendarZone ?? null)
  const [readingSyllabus, setReadingSyllabus] = useState(false)
  const [confirming, setConfirming] = useState(false)
  const heading = useRef(null)
  const now = wallNow(settings.timeZone)

  function build(nextCalendar = calendar, nextSettings = settings) {
    if (!nextCalendar) return openSettings()
    const zone = nextSettings.timeZone
    const wallToday = wallNow(zone)
    wallToday.setHours(0, 0, 0, 0)
    const { keep, past } = splitStarted(
      week ? weekToWall(week, zone).sessions : [],
      wallToday.getTime(),
      classes,
    )
    const pastIds = new Set(past.map(({ id }) => id))
    onChange({
      ...schedule,
      settings: nextSettings,
      changed: false,
      notices: [],
      history: [
        ...(schedule.history ?? []),
        ...(week?.sessions.filter(({ id }) => pastIds.has(id)) ?? []),
      ],
      week: weekFromWall(
        buildWeek({
          kept: keep,
          classes,
          settings: nextSettings,
          busy: rangesToWall(nextCalendar.busy, nextSettings.timeZone),
          hours: nextCalendar.hours,
          now: wallNow(nextSettings.timeZone),
        }),
        nextSettings.timeZone,
      ),
    })
    setView('week')
  }

  function openSettings() {
    setDraftSettings(settings)
    setView('settings')
  }

  // Start a fresh week when the old one has ended.
  const expired = view === 'week' && week !== null && weekIsOver(weekToWall(week, settings.timeZone), now)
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
  }, [view, editingId, readingSyllabus])

  const changeClasses = (next) => {
    onChange({ ...schedule, classes: next, changed: week !== null })
    setEditing(null)
  }

  function saveClass(value) {
    if (editing.id !== 'new') {
      return changeClasses(classes.map((c) => (c.id === editing.id ? { ...c, ...value } : c)))
    }
    changeClasses([...classes, { ...value, id: crypto.randomUUID() }])
  }

  const course = classes.find((item) => item.id === editingId)
  let title = TITLES[view]
  if (editing) title = course ? 'Edit class' : 'Add a class'
  if (readingSyllabus && course) title = `${course.name} syllabus`

  // The week needs the full width. Forms and lists are easier to read when narrower.
  const showingWeek = view === 'week' && !editing
  return (
    <div className={showingWeek ? '' : 'mx-auto max-w-2xl'}>
      <h1 ref={heading} tabIndex={-1} className="font-heading text-4xl outline-none">
        {title}
      </h1>

      {editing && readingSyllabus && course && (
        <SyllabusImport
          course={course}
          onSave={(syllabus) => {
            onChange({
              ...schedule,
              classes: classes.map((item) => (item.id === course.id ? { ...item, syllabus } : item)),
              changed: week !== null,
            })
            setReadingSyllabus(false)
          }}
          onCancel={() => setReadingSyllabus(false)}
        />
      )}

      {/* Hidden instead of removed, so unsaved changes to the class are kept. */}
      {editing && (
        <div className={readingSyllabus ? 'hidden' : 'mt-8'}>
          <ClassForm
            key={editing.id}
            course={course}
            onSave={saveClass}
            onCancel={() => setEditing(null)}
            onSyllabus={() => setReadingSyllabus(true)}
            onDelete={course ? () => setConfirming(true) : null}
          />
        </div>
      )}

      {!editing && view === 'classes' && (
        <ClassList
          classes={classes}
          now={now}
          onAdd={() => setEditing({ id: 'new' })}
          onEdit={setEditing}
          onBuild={() => build()}
          onSettings={openSettings}
        />
      )}

      {!editing && view === 'settings' && (
        <>
          <p className="text-muted mt-2 mb-8">
            Times that match your classes are labeled. Everything else is saved only as “Busy,” with no
            event names.
          </p>
          <CalendarSetup
            saved={calendar}
            classes={classes}
            minutes={draftSettings.sessionMinutes}
            submitLabel="Build my schedule"
            onRead={(next) => setCalendarZone(next.calendarZone ?? null)}
            onReady={(next) => {
              onCalendar(next)
              build(next, draftSettings)
            }}
            onRemove={() => {
              onCalendar(null)
              setView('classes')
            }}
            onCancel={() => setView(week ? 'week' : 'classes')}
          >
            <ScheduleSettings
              settings={draftSettings}
              calendarZone={calendarZone}
              onChange={setDraftSettings}
            />
          </CalendarSetup>
        </>
      )}

      {!editing && view === 'week' && week && !expired && (
        <>
          <Week
            schedule={schedule}
            calendar={calendar}
            live={live}
            onOpen={onOpen}
            onDismiss={() => onChange({ ...schedule, notices: [] })}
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
    </div>
  )
}
