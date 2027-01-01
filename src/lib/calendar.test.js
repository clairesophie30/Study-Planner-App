import {
  calendarFile,
  calendarFileName,
  checkStart,
  describeEvent,
  googleCalendarUrl,
  nextHour,
  toInputs,
} from './calendar.js'
import { createPlan, editTask, scheduleSession, startOf } from './plan.js'

const start = new Date('2027-01-04T21:00:00Z')
const now = new Date('2027-01-01T08:30:00Z')
const tasks = ['small', 'medium', 'medium', 'large'].map((size, i) => ({
  title: `Task ${i + 1}`,
  size,
  steps: ['Go.'],
  doneWhen: '',
}))
const make = (change = {}) =>
  createPlan({ subject: 'Biology', goal: 'Pass the quiz', minutes: 85, ...change }, tasks, 'ai')
const unfold = (text) => text.replace(/\r\n /g, '')

describe('calendar file', () => {
  it('has the right start, end, reminder, and ID', () => {
    const lines = calendarFile(make(), start, 'abc', now).split('\r\n')
    expect(lines).toContain('DTSTART:20270104T210000Z')
    expect(lines).toContain('DTEND:20270104T222500Z')
    expect(lines).toContain('DTSTAMP:20270101T083000Z')
    expect(lines).toContain('UID:abc@study-planner')
    expect(lines).toContain('TRIGGER:-PT10M')
    expect(lines.at(-2)).toBe('END:VCALENDAR')
  })

  it('escapes special characters so text cannot add calendar lines', () => {
    const plan = make({ subject: 'Art, Music; \\ More', goal: 'One\r\nBEGIN:VEVENT' })
    const text = unfold(calendarFile(plan, start, 'abc', now))
    expect(text).toContain('SUMMARY:Study: Art\\, Music\\; \\\\ More')
    expect(text.match(/^BEGIN:VEVENT/gm)).toHaveLength(1)
  })

  it('keeps every line within 75 bytes without breaking characters', () => {
    const plan = make({ goal: '学习🎉'.repeat(40) })
    const text = calendarFile(plan, start, 'abc', now)
    for (const line of text.split('\r\n')) {
      expect(new TextEncoder().encode(line).length).toBeLessThanOrEqual(75)
    }
    expect(unfold(text)).toContain('学习🎉'.repeat(40))
  })

  it('makes safe file names', () => {
    expect(calendarFileName('Mechanics of Materials!')).toBe('study-mechanics-of-materials.ics')
    expect(calendarFileName('数学')).toBe('study-session.ics')
  })
})

describe('event details', () => {
  it('lists the goal, tasks, and break', () => {
    const { title, notes } = describeEvent(make(), start)
    expect(title).toBe('Study: Biology')
    expect(notes).toContain('Goal: Pass the quiz')
    expect(notes).toContain('Task 4 (30 min)')
    expect(notes).toContain('Break (5 min)')
  })

  it('makes the event longer when the plan runs over', () => {
    const plan = editTask(make(), 'task-4', { ...tasks[3], fixedMinutes: 80 })
    expect(describeEvent(plan, start).end.toISOString()).toBe('2027-01-04T22:40:00.000Z')
  })

  it('fills in a Google Calendar link', () => {
    const url = new URL(googleCalendarUrl(make({ subject: 'R&D = fun' }), start))
    expect(url.origin).toBe('https://calendar.google.com')
    expect(url.searchParams.get('text')).toBe('Study: R&D = fun')
    expect(url.searchParams.get('dates')).toBe('20270104T210000Z/20270104T222500Z')
  })
})

describe('start time', () => {
  it('rejects missing and past times', () => {
    expect(checkStart({ date: '', time: '10:00' }, now).error).toMatch(/Choose a date/)
    expect(checkStart({ date: '2020-01-01', time: '10:00' }, now).error).toMatch(/hasn’t passed/)
  })

  it('reads the boxes in local time', () => {
    const inputs = toInputs(new Date(2027, 0, 4, 9, 5))
    expect(inputs).toEqual({ date: '2027-01-04', time: '09:05' })
    expect(checkStart(inputs, now).start).toEqual(new Date(2027, 0, 4, 9, 5))
  })

  it('starts at the next full hour, even across midnight', () => {
    expect(nextHour(new Date(2026, 11, 31, 23, 40))).toEqual(new Date(2027, 0, 1, 0, 0))
  })

  it('is kept on the plan through later edits', () => {
    const plan = editTask(scheduleSession(make(), start, 'abc'), 'task-1', { ...tasks[0], fixedMinutes: 15 })
    expect(startOf(plan)).toEqual(start)
    expect(plan.sessions[0].eventId).toBe('abc')
  })
})
