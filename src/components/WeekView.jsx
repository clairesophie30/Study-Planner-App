import { nextDays } from '../lib/freeTime.js'

const HALF_HOUR = 1_800_000
const hourLabel = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric' })

// A picture of 7 days. The list on the same screen gives the same times as text.
// Each layer is { label, color, times }, with times as [start, end] pairs.
export default function WeekView({ layers, hours, start, label }) {
  const days = nextDays(start, hours)
  const [{ open, close }] = days
  const marks = [0, 1, 2, 3].map((i) => open + ((close - open) * i) / 4)

  return (
    <div role="img" aria-label={label}>
      <div className="flex gap-1 sm:gap-2">
        <div className="w-10 shrink-0 pt-10 sm:w-12">
          <div className="text-muted relative h-64 text-xs">
            {marks.map((mark, i) => (
              <span key={mark} className="absolute" style={{ top: `${i * 25}%` }}>
                {hourLabel(Math.round(mark / HALF_HOUR) * HALF_HOUR)}
              </span>
            ))}
          </div>
        </div>
        {days.map((column) => {
          const percent = (ms) => `${(ms / (column.close - column.open)) * 100}%`
          return (
            <div key={column.open} className="min-w-0 flex-1">
              <div className="text-muted h-10 text-center text-xs sm:text-sm">
                {column.day.toLocaleDateString(undefined, { weekday: 'short' })}
                <br />
                {column.day.getDate()}
              </div>
              <div className="bg-panel relative h-64 overflow-hidden rounded-md">
                {layers.flatMap((layer, i) =>
                  layer.times
                    .filter(([from, to]) => to > column.open && from < column.close)
                    .map(([from, to]) => {
                      const top = Math.max(from, column.open)
                      const bottom = Math.min(to, column.close)
                      return (
                        <div
                          key={`${i}-${from}`}
                          className="absolute inset-x-0.5 rounded-sm"
                          style={{
                            backgroundColor: layer.color,
                            top: percent(top - column.open),
                            height: percent(bottom - top),
                          }}
                        />
                      )
                    }),
                )}
              </div>
            </div>
          )
        })}
      </div>
      <div className="text-muted mt-3 flex flex-wrap gap-x-5 gap-y-1 text-sm">
        {layers.map((layer, i) => (
          <span key={i} className="flex min-w-0 items-center gap-2">
            <span className="h-3 w-3 shrink-0 rounded-sm" style={{ backgroundColor: layer.color }} />
            <span className="min-w-0 break-words">{layer.label}</span>
          </span>
        ))}
      </div>
    </div>
  )
}
