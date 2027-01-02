import { useEffect, useRef, useState } from 'react'
import ConfirmDialog from '../components/ConfirmDialog.jsx'
import OwnWay from '../components/OwnWay.jsx'
import SessionSetup from '../components/SessionSetup.jsx'
import { CLEARED } from '../lib/sessions.js'
import { sessionIdeas } from '../lib/syllabus.js'
import { toWall, zoneNote } from '../lib/timeZone.js'
import PlanScreen from './PlanScreen.jsx'

function describeTime({ start, end }, timeZone) {
  const from = toWall(start, timeZone)
  const to = toWall(end, timeZone)
  const day = from.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })
  const clock = (date) => date.toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
  const zone = zoneNote(timeZone)
  return `${day}, ${clock(from)} to ${clock(to)}${zone && ` ${zone}`}`
}

// One study session from the schedule, with its own plan or summary.
export default function SessionScreen({ session, course, timeZone, onChange, onBack }) {
  const [goal, setGoal] = useState(session.goal ?? '')
  const [confirming, setConfirming] = useState(false)
  const heading = useRef(null)
  const when = describeTime(session, timeZone)
  const minutes = Math.round((session.end - session.start) / 60_000)
  const startOver = () => {
    setConfirming(false)
    setGoal(session.goal ?? '')
    onChange(CLEARED)
  }

  useEffect(() => heading.current?.focus(), [])

  return (
    <>
      <button
        type="button"
        onClick={onBack}
        className="text-forest mb-6 rounded-md font-medium underline underline-offset-4"
      >
        Back to schedule
      </button>

      {session.plan ? (
        <PlanScreen
          plan={session.plan}
          scheduled={when}
          timeZone={timeZone}
          onChange={(plan) => onChange({ plan })}
          onDelete={startOver}
        />
      ) : (
        <>
          <h1 ref={heading} tabIndex={-1} className="font-heading text-4xl break-words outline-none">
            {course.name}
          </h1>
          <p className="text-muted mt-2">
            {when}, {minutes} minutes
          </p>
          {session.own ? (
            <>
              <p className="mt-2 max-w-2xl text-lg break-words">{session.goal}</p>
              <OwnWay
                session={session}
                onChange={onChange}
                onStartOver={() => (session.summary?.trim() ? setConfirming(true) : startOver())}
              />
            </>
          ) : (
            <SessionSetup
              subject={course.name}
              minutes={minutes}
              goal={goal}
              ideas={sessionIdeas(course, toWall(session.start, timeZone))}
              onGoal={setGoal}
              onPlan={(plan) => onChange({ goal: plan.goal, plan, className: course.name })}
              onOwnWay={(text) => onChange({ goal: text, own: true, className: course.name })}
            />
          )}
        </>
      )}

      {confirming && (
        <ConfirmDialog
          title="Start this session over?"
          confirmLabel="Start over"
          onConfirm={startOver}
          onCancel={() => setConfirming(false)}
        >
          What you wrote for this session will be deleted.
        </ConfirmDialog>
      )}
    </>
  )
}
