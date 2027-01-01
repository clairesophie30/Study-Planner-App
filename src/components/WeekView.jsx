import { nextDays } from '../lib/freeTime.js'

const HOUR = 3_600_000
const hourLabel = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric' })

// A picture of the next 7 days. The list below it gives the same times as text.
export default function WeekView({ busy, suggested, hours, now }) {
  const days = nextDays(now, hours)
  const [{ open, close }] = days
  const marks = [0, 1, 2, 3].map((i) => open + ((close - open) * i) / 4)

  return (
    <div role="img" aria-label="Your next 7 days, showing busy and suggested times">
      <div className="flex gap-1 sm:gap-2">
        <div className="w-10 shrink-0 pt-10 sm:w-12">
          <div className="text-muted relative h-64 text-xs">
            {marks.map((mark, i) => (
              <span key={mark} className="absolute" style={{ top: `${i * 25}%` }}>
                {hourLabel(Math.round(mark / (HOUR / 2)) * (HOUR / 2))}
              </span>
            ))}
          </div>
        </div>
        {days.map((column) => {
          const blocks = (times, className) =>
            times
              .filter(([start, end]) => end > column.open && start < column.close)
              .map(([start, end]) => {
                const top = Math.max(start, column.open)
                const bottom = Math.min(end, column.close)
                const percent = (ms) => `${(ms / (column.close - column.open)) * 100}%`
                return (
                  <div
                    key={start}
                    className={`absolute inset-x-0.5 rounded-sm ${className}`}
                    style={{ top: percent(top - column.open), height: percent(bottom - top) }}
                  />
                )
              })
          return (
            <div key={column.open} className="min-w-0 flex-1">
              <div className="text-muted h-10 text-center text-xs sm:text-sm">
                {column.day.toLocaleDateString(undefined, { weekday: 'short' })}
                <br />
                {column.day.getDate()}
              </div>
              <div className="bg-panel relative h-64 overflow-hidden rounded-md">
                {blocks(busy, 'bg-busy')}
                {blocks(suggested, 'bg-forest')}
              </div>
            </div>
          )
        })}
      </div>
      <div className="text-muted mt-3 flex gap-5 text-sm">
        <span className="flex items-center gap-2">
          <span className="bg-busy h-3 w-3 rounded-sm" /> Busy
        </span>
        <span className="flex items-center gap-2">
          <span className="bg-forest h-3 w-3 rounded-sm" /> Suggested
        </span>
      </div>
    </div>
  )
}
