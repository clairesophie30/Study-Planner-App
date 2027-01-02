import { formatWhen } from '../lib/calendar.js'
import { doneCount, nextTask, startOf, tasksOf } from '../lib/plan.js'

const UPCOMING = ['Past sessions', 'Settings']

function PlanCard({ plan, timeZone, onOpen }) {
  const total = tasksOf(plan).length
  const done = doneCount(plan)
  const next = nextTask(plan)
  const start = startOf(plan)
  return (
    <li>
      <button
        type="button"
        onClick={onOpen}
        className="bg-panel hover:bg-sage block w-full rounded-lg p-5 text-left"
      >
        <span className="flex items-baseline justify-between gap-4">
          <span className="min-w-0 text-lg font-medium break-words">{plan.subject}</span>{' '}
          <span className="text-muted shrink-0 text-sm">
            {done} of {total} done
          </span>
        </span>{' '}
        <span className="text-muted block text-sm break-words">{plan.goal}</span>
        {next && (
          <>
            <span className="bg-sage my-3 block h-1.5 overflow-hidden rounded-full" aria-hidden="true">
              <span className="bg-forest block h-full" style={{ width: `${(done / total) * 100}%` }} />
            </span>{' '}
            <span className="block break-words">Next: {next.title}</span>
            {start && <span className="block">Planned for {formatWhen(start, timeZone)}</span>}
          </>
        )}{' '}
        <span className="text-forest mt-2 block font-medium underline underline-offset-4">
          {next ? 'Continue plan' : 'View plan'}
        </span>
      </button>
    </li>
  )
}

function PlanList({ title, plans, timeZone, onOpen }) {
  if (plans.length === 0) return null
  return (
    <section className="mt-10">
      <h2 className="font-heading text-2xl">{title}</h2>
      <ul className="mt-3 space-y-3">
        {plans.map(({ id, plan }) => (
          <PlanCard key={id} plan={plan} timeZone={timeZone} onOpen={() => onOpen(id)} />
        ))}
      </ul>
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

export default function HomeScreen({ plans, schedule, onCreate, onOpen, onSchedule }) {
  const { timeZone } = schedule.settings
  const isFinished = ({ plan }) => nextTask(plan) === null
  const returning = plans.length > 0 || schedule.week !== null
  return (
    <>
      <h1 className="font-heading text-4xl">{returning ? 'Welcome back' : 'Ready to study?'}</h1>
      {!returning && (
        <p className="text-muted mt-3 text-lg">Turn your goal into a plan you can finish today.</p>
      )}

      <div className="mt-8 space-y-3">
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
          className="bg-forest hover:bg-forest-dark w-full rounded-md px-4 py-4 text-left font-medium text-white"
        >
          Create study session
        </button>
      </div>

      <PlanList
        title="Your plans"
        plans={plans.filter((entry) => !isFinished(entry))}
        {...{ timeZone, onOpen }}
      />
      <PlanList title="Finished" plans={plans.filter(isFinished)} {...{ timeZone, onOpen }} />

      <div className="mt-10 space-y-3">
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
