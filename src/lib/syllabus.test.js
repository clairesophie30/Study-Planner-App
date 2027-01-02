import { DEFAULT_HOURS } from './freeTime.js'
import { dueThisWeek, nextExam, removeContacts, sessionIdeas } from './syllabus.js'
import { DEFAULT_SETTINGS, buildWeek } from './weekPlan.js'

const day = (number, hour = 9) => new Date(2027, 0, number, hour)
const syllabus = [
  { type: 'exam', title: 'Midterm 1', date: '2027-01-20' },
  { type: 'exam', title: 'Final', date: '2027-04-22' },
  { type: 'assignment', title: 'Problem set 1', date: '2027-01-08' },
  { type: 'assignment', title: 'Problem set 2', date: '2027-01-15' },
  { type: 'topic', title: 'Axial stress', date: '2027-01-04' },
  { type: 'topic', title: 'Torsion', date: '2027-01-11' },
]
const course = (change) => ({
  id: 'a', name: 'A', credits: 4, difficulty: 'medium', confidence: 'medium', examDate: null, hours: null, ...change,
})

describe('removeContacts', () => {
  it('removes emails and phone numbers but keeps dates and times', () => {
    const text = 'Prof. Lee, lee.j@school.edu, (617) 555-0123 or 617-555-0199. Exam 02-03-2027, 1:35 - 2:40, ME 4508.'
    const result = removeContacts(text)
    expect(result).not.toMatch(/school|555/)
    expect(result).toContain('Exam 02-03-2027, 1:35 - 2:40, ME 4508.')
  })
})

describe('nextExam', () => {
  it('moves on by itself after each exam', () => {
    expect(nextExam({ syllabus }, day(20)).title).toBe('Midterm 1')
    expect(nextExam({ syllabus }, day(21)).title).toBe('Final')
    expect(nextExam({ syllabus }, new Date(2027, 5, 1)).title).toBe('Final')
    expect(nextExam({ syllabus, examDate: '2027-01-10' }, day(4)).date).toBe('2027-01-10')
    expect(nextExam({}, day(4))).toBeNull()
  })
})

describe('sessionIdeas', () => {
  it('uses what is happening on the day of the session', () => {
    expect(sessionIdeas({ syllabus }, day(7))).toEqual([
      'Work on Problem set 1, due tomorrow',
      'Work on Problem set 2, due January 15',
      'Review this week’s topic: Axial stress',
      'Get ready for Midterm 1, in 13 days',
    ])
    expect(sessionIdeas({ syllabus }, day(12))).toEqual([
      'Work on Problem set 2, due Friday',
      'Review this week’s topic: Torsion',
      'Get ready for Midterm 1, in 8 days',
    ])
    expect(sessionIdeas({}, day(7))).toEqual([])
  })
})

describe('due dates in the schedule', () => {
  const classes = ['a', 'b', 'c', 'd'].map((id) => course({ id }))
  const build = (list, change) =>
    buildWeek({ classes: list, settings: DEFAULT_SETTINGS, busy: [], hours: DEFAULT_HOURS, now: day(4, 7), ...change })
  const firstDay = (week, id) => new Date(week.sessions.find(({ classId }) => classId === id).start).getDate()

  it('finds what is due in the next 7 days', () => {
    expect(dueThisWeek({ syllabus }, day(4))).toEqual([4])
    expect(dueThisWeek({ syllabus }, day(9))).toEqual([6])
  })

  it.each([4, 5, 6, 8])('gives a class a session before something due on January %i', (due) => {
    for (const late of ['a', 'd']) {
      const list = classes.map((item) =>
        item.id === late
          ? { ...item, syllabus: [{ type: 'assignment', title: 'X', date: `2027-01-0${due}` }] }
          : item,
      )
      const week = build(list)
      expect(firstDay(week, late)).toBeLessThan(Math.max(due, 5))
      expect(week.sessions).toHaveLength(build(classes).sessions.length)
    }
  })
})
