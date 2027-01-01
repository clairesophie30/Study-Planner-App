import { useEffect, useRef } from 'react'
import { formatStart } from '../lib/schedule.js'

const SIZE_NAMES = { small: 'Small', medium: 'Medium', large: 'Large' }

function Task({ task }) {
  return (
    <div className="bg-panel rounded-md p-5">
      <h2 className="font-heading text-xl">{task.title}</h2>
      <p className="text-muted mt-1 text-sm">
        {SIZE_NAMES[task.size]}, {task.minutes} min
      </p>
      <ol className="mt-4 list-decimal space-y-2 pl-5">
        {task.steps.map((step, i) => (
          <li key={i}>{step}</li>
        ))}
      </ol>
      <p className="mt-4">
        <strong className="font-medium">Done when:</strong> {task.doneWhen}
      </p>
    </div>
  )
}

export default function PlanScreen({ plan, onEditDetails, onNewPlan }) {
  const heading = useRef(null)
  const [session] = plan.sessions

  // Move focus to the new screen so screen readers announce it.
  useEffect(() => heading.current?.focus(), [])

  return (
    <>
      <h1
        ref={heading}
        tabIndex={-1}
        className="font-heading text-4xl break-words outline-none"
      >
        {plan.subject}
      </h1>
      <p className="mt-3 text-lg break-words">{plan.goal}</p>
      <p className="text-muted mt-1">{session.minutes} minutes</p>

      {plan.source === 'sample' && (
        <p className="bg-sage text-forest mt-5 rounded-md px-4 py-3">
          This is a sample plan. Its tasks are general and weren’t written by AI for your goal.
        </p>
      )}

      <ol className="mt-8 space-y-4">
        {session.items.map((item) => (
          <li key={item.id} className="grid grid-cols-[2.75rem_minmax(0,1fr)] gap-2">
            <span className="text-muted pt-5 text-sm tabular-nums">{formatStart(item.start)}</span>
            {item.type === 'break' ? (
              <p className="text-muted border-line border-y border-dashed px-5 py-4">
                Break, {item.minutes} min
              </p>
            ) : (
              <Task task={item} />
            )}
          </li>
        ))}
      </ol>

      <div className="mt-8 flex flex-wrap gap-3">
        <button
          type="button"
          onClick={onEditDetails}
          className="border-forest text-forest hover:bg-sage rounded-md border px-5 py-3 font-medium"
        >
          Change details
        </button>
        <button
          type="button"
          onClick={onNewPlan}
          className="text-forest rounded-md px-5 py-3 font-medium underline underline-offset-4"
        >
          Start a new plan
        </button>
      </div>
    </>
  )
}
