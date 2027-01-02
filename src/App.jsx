import { useRef, useState } from 'react'
import ConfirmDialog from './components/ConfirmDialog.jsx'
import Header from './components/Header.jsx'
import { loadCalendar, removeCalendar, saveCalendar } from './lib/calendarStorage.js'
import { scheduleSession } from './lib/plan.js'
import { loadSchedule, saveSchedule } from './lib/scheduleStorage.js'
import { replaceSession } from './lib/sessions.js'
import { loadPlan, savePlan } from './lib/storage.js'
import FindTimeScreen from './screens/FindTimeScreen.jsx'
import { rangesToWall, wallNow, weekFromWall, weekToWall, fromWall } from './lib/timeZone.js'
import { useLiveCalendar } from './lib/useLiveCalendar.js'
import { adjustWeek } from './lib/weekPlan.js'
import HomeScreen from './screens/HomeScreen.jsx'
import NewPlanScreen from './screens/NewPlanScreen.jsx'
import PlanScreen from './screens/PlanScreen.jsx'
import ScheduleScreen from './screens/ScheduleScreen.jsx'
import SessionScreen from './screens/SessionScreen.jsx'

const EMPTY_FORM = { subject: '', minutes: '60', goal: '' }

const WIDTHS = {
  home: 'max-w-md',
  'new-plan': 'max-w-md',
  plan: 'max-w-5xl',
  'find-time': 'max-w-5xl',
  schedule: 'max-w-5xl',
  session: 'max-w-5xl',
}

export default function App() {
  const [screen, setScreen] = useState('home')
  const [form, setForm] = useState(EMPTY_FORM)
  const [plan, setPlan] = useState(loadPlan)
  const [schedule, setSchedule] = useState(loadSchedule)
  // The newest schedule, for work that finishes later, such as an AI plan.
  const latestSchedule = useRef(schedule)
  const [openId, setOpenId] = useState(null)
  const [calendar, setCalendar] = useState(() => loadCalendar())
  const [saved, setSaved] = useState(true)
  const [askReplace, setAskReplace] = useState(false)

  function go(next) {
    setScreen(next)
    window.scrollTo(0, 0)
  }

  function changePlan(next) {
    setPlan(next)
    setSaved(savePlan(next))
  }

  function changeSchedule(next) {
    latestSchedule.current = next
    setSchedule(next)
    setSaved(saveSchedule(next))
  }

  function changeCalendar(next) {
    setCalendar(next)
    if (next) setSaved(saveCalendar(next))
    else removeCalendar()
  }

  // A linked calendar was just checked. Move any study session that now clashes with it.
  function applyCalendar(fresh) {
    const next = { ...calendar, ...fresh }
    changeCalendar(next)
    if (!schedule.week) return
    const { timeZone } = schedule.settings
    const { week, moved } = adjustWeek({
      week: weekToWall(schedule.week, timeZone),
      settings: schedule.settings,
      busy: rangesToWall(next.busy, timeZone),
      hours: next.hours,
      now: wallNow(timeZone),
    })
    if (moved.length === 0) return
    const real = (ms) => (ms === null ? null : fromWall(ms, timeZone).getTime())
    changeSchedule({
      ...schedule,
      week: weekFromWall(week, timeZone),
      notices: [
        ...(schedule.notices ?? []),
        ...moved.map(({ classId, from, to }) => ({ classId, from: real(from), to: real(to) })),
      ],
    })
  }
  const live = useLiveCalendar(calendar?.link, schedule.classes, applyCalendar)

  function startNew() {
    setAskReplace(false)
    setForm(EMPTY_FORM)
    go('new-plan')
  }

  const openSession = schedule.week?.sessions.find(({ id }) => id === openId)
  const openCourse = schedule.classes.find(({ id }) => id === openSession?.classId)

  const createPlan = () => (plan ? setAskReplace(true) : go('new-plan'))

  return (
    <>
      <Header onHome={() => go('home')} />
      <main
        className={`mx-auto w-full px-5 pt-10 pb-16 sm:pt-14 ${
          WIDTHS[screen]
        }`}
      >
        {!saved && (
          <p role="alert" className="border-alert bg-panel mb-6 rounded-md border px-4 py-3">
            This browser isn’t saving your work. Keep this tab open so you don’t lose it.
          </p>
        )}
        {screen === 'home' && (
          <HomeScreen
            plan={plan}
            schedule={schedule}
            onCreate={createPlan}
            onContinue={() => go('plan')}
            onSchedule={() => go('schedule')}
          />
        )}
        {screen === 'new-plan' && (
          <NewPlanScreen
            form={form}
            onChange={setForm}
            onPlan={(next) => {
              changePlan(next)
              go('plan')
            }}
          />
        )}
        {screen === 'plan' && (
          <PlanScreen
            plan={plan}
            timeZone={schedule.settings.timeZone}
            onChange={changePlan}
            onNewPlan={createPlan}
            onFindTime={() => go('find-time')}
            onDelete={() => {
              changePlan(null)
              setForm(EMPTY_FORM)
              go('home')
            }}
          />
        )}
        {screen === 'schedule' && (
          <ScheduleScreen
            schedule={schedule}
            calendar={calendar}
            live={live}
            onCalendar={changeCalendar}
            onChange={changeSchedule}
            onOpen={(id) => {
              setOpenId(id)
              go('session')
            }}
          />
        )}
        {screen === 'session' && openCourse && (
          <SessionScreen
            key={openId}
            session={openSession}
            course={openCourse}
            timeZone={schedule.settings.timeZone}
            onBack={() => go('schedule')}
            onChange={(change) =>
              changeSchedule(replaceSession(latestSchedule.current, openId, change))
            }
          />
        )}
        {screen === 'find-time' && (
          <FindTimeScreen
            plan={plan}
            classes={schedule.classes}
            calendar={calendar}
            onCalendar={changeCalendar}
            timeZone={schedule.settings.timeZone}
            onBack={() => go('plan')}
            onChoose={(start) => {
              const eventId = plan.sessions[0].eventId ?? crypto.randomUUID()
              changePlan(scheduleSession(plan, start, eventId))
              go('plan')
            }}
          />
        )}
      </main>

      {askReplace && (
        <ConfirmDialog
          title="Replace your current plan?"
          confirmLabel="Start a new plan"
          onConfirm={startNew}
          onCancel={() => setAskReplace(false)}
        >
          Your {plan.subject} plan stays until the new one is ready. Then its tasks and summaries
          are deleted.
        </ConfirmDialog>
      )}
    </>
  )
}
