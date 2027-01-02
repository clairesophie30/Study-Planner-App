import { useEffect, useState } from 'react'
import { placeOnDay, visibleHours, weekDays } from '../lib/calendarBlocks.js'
import { wallNow } from '../lib/timeZone.js'
import { useIsWide } from '../lib/useIsWide.js'

const WIDE_HOUR = 48
const NARROW_HOUR = 56

const clock = (ms) => new Date(ms).toLocaleTimeString(undefined, { hour: 'numeric', minute: '2-digit' })
const hourName = (hour) => new Date(2027, 0, 1, hour).toLocaleTimeString(undefined, { hour: 'numeric' })
const fullDay = (date) =>
  date.toLocaleDateString(undefined, { weekday: 'long', month: 'long', day: 'numeric' })

function Block({ block, place, first, last, hourHeight, onSelect }) {
  const top = Math.max(place.top, first * 60)
  const bottom = Math.min(place.bottom, last * 60)
  if (bottom <= top) return null
  const height = ((bottom - top) / 60) * hourHeight - 2
  const time = `${clock(block.start)} to ${clock(block.end)}`
  const text = height >= 16 && (
    <>
      <span className={`font-medium ${height >= 60 ? 'line-clamp-2' : 'block truncate'}`}>{block.label}</span>
      {height >= 32 && (
        <span className="block truncate">
          {block.kind && `${block.kind}, `}
          {hourHeight === WIDE_HOUR ? clock(block.start) : time}
        </span>
      )}
    </>
  )
  const props = {
    title: [block.label, block.kind, time].filter(Boolean).join(', '),
    style: {
      top: ((top - first * 60) / 60) * hourHeight + 1,
      height,
      ...(block.light
        ? { borderLeft: `4px solid ${block.color}`, backgroundColor: `color-mix(in srgb, ${block.color} 14%, white)` }
        : { backgroundColor: block.color, color: block.textColor ?? 'white' }),
    },
    className: 'absolute inset-x-0.5 overflow-hidden rounded px-1.5 py-0.5 text-left text-xs leading-4',
  }
  if (!block.target) return <div {...props}>{text}</div>
  return (
    <button
      type="button"
      {...props}
      aria-label={`${block.label}, ${fullDay(new Date(block.start))}, ${time}`}
      onClick={() => onSelect(block.target)}
      className={`${props.className} hover:brightness-110`}
    >
      {text}
    </button>
  )
}

function DayColumn({ day, blocks, first, last, hourHeight, now, note, onSelect }) {
  const nowPlace = placeOnDay({ start: now.getTime(), end: now.getTime() + 60_000 }, day)
  const nowTop = nowPlace && ((nowPlace.top - first * 60) / 60) * hourHeight
  return (
    <div
      className="bg-panel relative min-w-0 overflow-hidden rounded-md"
      style={{ height: (last - first) * hourHeight }}
    >
      {Array.from({ length: last - first - 1 }, (_, i) => (
        <div
          key={i}
          className="border-stone absolute inset-x-0 border-t"
          style={{ top: (i + 1) * hourHeight }}
        />
      ))}
      {note && <p className="text-muted absolute inset-x-0 top-1/3 text-center text-sm">{note}</p>}
      {blocks.map((block) => {
        const place = placeOnDay(block, day)
        return (
          place && (
            <Block
              key={block.id}
              {...{ block, place, first, last, hourHeight, onSelect }}
            />
          )
        )
      })}
      {nowPlace && nowTop >= 0 && nowTop <= (last - first) * hourHeight && (
        <div className="border-alert pointer-events-none absolute inset-x-0 border-t-2" style={{ top: nowTop }} />
      )}
    </div>
  )
}

function Hours({ first, last, hourHeight }) {
  return (
    <div className="text-muted relative text-xs" style={{ height: (last - first) * hourHeight }}>
      {Array.from({ length: last - first }, (_, i) => (
        <span
          key={i}
          className={`absolute right-1 whitespace-nowrap ${i === 0 ? '' : '-translate-y-1/2'}`}
          style={{ top: i * hourHeight }}
        >
          {hourName(first + i)}
        </span>
      ))}
    </div>
  )
}

// Shows a whole week when there's room, and one day at a time on a phone.
// Dates and blocks are in wall time for the given time zone.
// A block is { id, label, kind, color, start, end }, where kind is optional. Blocks with a target can be clicked.
export default function WeekCalendar({ start, blocks, timeZone, dayNote, emptyNote, onSelect }) {
  const wide = useIsWide()
  const days = weekDays(start)
  const [now, setNow] = useState(() => wallNow(timeZone))
  const [picked, setPicked] = useState(() => {
    const today = days.findIndex((day) => day.toDateString() === now.toDateString())
    return Math.max(today, 0)
  })

  useEffect(() => {
    const timer = setInterval(() => setNow(wallNow(timeZone)), 60_000)
    return () => clearInterval(timer)
  }, [timeZone])

  const isToday = (day) => day.toDateString() === now.toDateString()
  const { first, last } = visibleHours(blocks, days)
  const name = (day) => (
    <>
      {day.toLocaleDateString(undefined, { weekday: 'short' })}{' '}
      <span className={wide ? '' : 'block font-medium'}>{day.getDate()}</span>
    </>
  )
  const column = (day, hourHeight) => (
    <DayColumn
      key={day.getTime()}
      note={emptyNote?.(day)}
      {...{ day, blocks, first, last, hourHeight, now, onSelect }}
    />
  )

  if (wide) {
    return (
      <div className="grid grid-cols-[3.25rem_repeat(7,minmax(0,1fr))] gap-1.5">
        <span />
        {days.map((day) => (
          <div key={day.getTime()} className="pb-1 text-center text-sm">
            <p className={isToday(day) ? 'text-forest font-medium' : ''}>{name(day)}</p>
            {dayNote && <p className="text-muted text-xs">{dayNote(day)}</p>}
          </div>
        ))}
        <Hours {...{ first, last }} hourHeight={WIDE_HOUR} />
        {days.map((day) => column(day, WIDE_HOUR))}
      </div>
    )
  }

  return (
    <div>
      <div role="group" aria-label="Choose a day" className="mb-4 grid grid-cols-7 gap-1">
        {days.map((day, i) => (
          <button
            key={day.getTime()}
            type="button"
            aria-pressed={i === picked}
            onClick={() => setPicked(i)}
            className={`rounded-md py-2 text-center text-sm ${
              i === picked ? 'bg-forest text-white' : 'bg-panel hover:bg-sage'
            }`}
          >
            {name(day)}
            {dayNote && <span className="block text-xs">{dayNote(day)}</span>}
          </button>
        ))}
      </div>
      <p className="mb-2 font-medium">{fullDay(days[picked])}</p>
      <div className="grid grid-cols-[3rem_minmax(0,1fr)] gap-1.5">
        <Hours {...{ first, last }} hourHeight={NARROW_HOUR} />
        {column(days[picked], NARROW_HOUR)}
      </div>
    </div>
  )
}
