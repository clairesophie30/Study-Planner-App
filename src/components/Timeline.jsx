import { Fragment } from 'react'
import { formatStart } from '../lib/schedule.js'

const ICONS = {
  done: 'M3 8.5 6.5 12 13 4.5',
  open: 'M3 3h10v10H3z',
  locked: 'M4 7.5h8V13H4zM5.5 7.5V5a2.5 2.5 0 0 1 5 0v2.5',
}
const STATE_NAMES = { done: 'Done', open: 'Next', locked: 'Locked' }
const COLORS = { done: 'bg-sage text-forest', open: 'bg-panel text-ink', locked: 'bg-stone text-muted' }

function StateIcon({ state }) {
  return (
    <svg viewBox="0 0 16 16" className="mt-1 h-4 w-4 shrink-0" aria-hidden="true">
      <path
        d={ICONS[state]}
        fill="none"
        stroke="currentColor"
        strokeWidth="1.75"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  )
}

// On small screens, details holds the open task's panel and appears under that task.
export default function Timeline({ items, nextId, selectedId, onSelect, details }) {
  return (
    <ol className="space-y-2">
      {items.map((item) => {
        if (item.type === 'break') {
          return (
            <li key={item.id} className="text-muted grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2 text-sm">
              <span className="py-2 tabular-nums">{formatStart(item.start)}</span>
              <span className="border-line border-y border-dashed px-3 py-2">
                Break, {item.minutes} min
              </span>
            </li>
          )
        }

        const { task } = item
        const state = task.done ? 'done' : task.id === nextId ? 'open' : 'locked'
        const selected = task.id === selectedId
        return (
          <Fragment key={item.id}>
            <li className="grid grid-cols-[2.5rem_minmax(0,1fr)] gap-2">
              <span className="text-muted pt-3 text-sm tabular-nums">{formatStart(item.start)}</span>
              <button
                type="button"
                aria-current={selected ? 'true' : undefined}
                onClick={() => onSelect(task.id)}
                // Longer tasks are taller, so the timeline shows where the time goes.
                style={{ minHeight: `${2.75 + Math.min(item.minutes, 90) * 0.07}rem` }}
                className={`flex items-start gap-2 rounded-md px-3 py-2.5 text-left ${
                  selected ? 'bg-forest text-white' : `${COLORS[state]} hover:bg-sage`
                }`}
              >
                <StateIcon state={state} />
                <span className="min-w-0 flex-1 break-words">
                  {task.title}
                  <span className="sr-only">, {STATE_NAMES[state]}</span>
                </span>{' '}
                <span className="shrink-0 pt-0.5 text-sm">{item.minutes} min</span>
              </button>
            </li>
            {selected && details && <li>{details}</li>}
          </Fragment>
        )
      })}
    </ol>
  )
}
