import { formatWhen } from '../lib/calendar.js'
import { doneCount, nextTask, startOf, tasksOf } from '../lib/plan.js'

const UPCOMING = ['Past sessions', 'Settings']

function PlanCard({ plan, timeZone, onContinue }) {
  const total = tasksOf(plan).length
  const done = doneCount(plan)
  const next = nextTask(plan)
  const start = startOf(plan)
  return (
    <section aria-label="Your current plan" className="bg-panel mb-6 rounded-lg p-5">
      <div className="flex items-baseline justify-between gap-4">
        <h2 className="min-w-0 text-lg font-medium break-words">{plan.subject}</h2>
        <p className="text-muted shrink-0 text-sm">
          {done} of {total} done
        </p>
      </div>
      <div className="bg-sage my-3 h-1.5 overflow-hidden rounded-full" aria-hidden="true">
        <div className="bg-forest h-full" style={{ width: `${(done / total) * 100}%` }} />
      </div>
      <p className="text-muted break-words">{next ? `Next: ${next.title}` : 'Plan complete'}</p>
      {start && next && <p className="mt-1">Planned for {formatWhen(start, timeZone)}</p>}
      <button
        type="button"
        onClick={onContinue}
        className="bg-forest hover:bg-forest-dark mt-4 w-full rounded-md py-3 font-medium text-white"
      >
        {next ? 'Continue plan' : 'View plan'}
      </button>
    </section>
  )
}

function nextSession({ classes, settings, week, notices = [] }) {
  if (notices.length > 0) return 'Your calendar changed. See what moved'
  const now = Date.now()
  for (const { classId, start, end, done } of week?.sessions ?? []) {
    if (done) continue
    const course = classes.find((item) => item.id === classId)
    if (course && end > now) return `Next: ${course.name}, ${formatWhen(new Date(start), settings.timeZone)}`
  }
  return 'Fit every class around your week'
}

export default function HomeScreen({ plan, schedule, onCreate, onContinue, onSchedule }) {
  return (
    <>
      <h1 className="font-heading text-4xl">{plan ? 'Welcome back' : 'Ready to study?'}</h1>
      {plan ? (
        <div className="mt-6">
          <PlanCard plan={plan} timeZone={schedule.settings.timeZone} onContinue={onContinue} />
        </div>
      ) : (
        <p className="text-muted mt-3 mb-8 text-lg">
          Turn your goal into a plan you can finish today.
        </p>
      )}

      <div className="space-y-3">
        <button
          type="button"
          onClick={onSchedule}
          className="border-forest hover:bg-sage w-full rounded-md border px-4 py-4 text-left"
        >
          <span className="text-forest block font-medium">My study schedule</span>{' '}
          <span className="text-muted block text-sm break-words">{nextSession(schedule)}</span>
        </button>
        <button
          type="button"
          onClick={onCreate}
          className={`w-full rounded-md border px-4 py-4 text-left font-medium ${
            plan
              ? 'border-forest text-forest hover:bg-sage'
              : 'border-forest bg-forest hover:bg-forest-dark text-white'
          }`}
        >
          Create study session
        </button>

        {UPCOMING.map((name) => (
          <button
            key={name}
            type="button"
            disabled
            className="bg-stone text-muted flex w-full items-center justify-between rounded-md px-4 py-4 text-left"
          >
            <span>{name}</span> <span className="text-sm">Coming soon</span>
          </button>
        ))}
      </div>
    </>
  )
}
