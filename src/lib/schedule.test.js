import { MAX_MINUTES, MIN_MINUTES, checkRequest } from '../../functions/shared/rules.js'
import { createPlan } from './plan.js'
import { sampleTasks } from './samplePlan.js'
import { formatStart, minutesOver, splitMinutes, timelineItems } from './schedule.js'

describe('splitMinutes', () => {
  it('splits 80 minutes 1:2:2:3', () => {
    expect(splitMinutes(80, ['small', 'medium', 'medium', 'large'])).toEqual([10, 20, 20, 30])
  })

  it('gives every task at least 5 minutes', () => {
    expect(splitMinutes(15, ['small', 'large', 'large'])).toEqual([5, 5, 5])
  })

  it('gives leftover minutes to the biggest task', () => {
    expect(splitMinutes(32, ['small', 'medium', 'large'])).toEqual([5, 10, 17])
  })

  it('refuses when the tasks cannot fit', () => {
    expect(() => splitMinutes(10, ['small', 'small', 'small'])).toThrow()
  })
})

const sessionFor = (tasks, minutes) =>
  createPlan({ subject: 'a', goal: 'b', minutes }, tasks, 'ai').sessions[0]

describe('timeline', () => {
  it('puts an 85-minute session in order with a break', () => {
    const tasks = ['small', 'medium', 'medium', 'large'].map((size) => ({ size }))
    const items = timelineItems(sessionFor(tasks, 85))
    expect(items.map(({ type, start, minutes }) => [type, start, minutes])).toEqual([
      ['task', 0, 10],
      ['task', 10, 20],
      ['break', 30, 5],
      ['task', 35, 20],
      ['task', 55, 30],
    ])
  })

  it('adds up exactly for every allowed session length', () => {
    for (let minutes = MIN_MINUTES; minutes <= MAX_MINUTES; minutes += 1) {
      const session = sessionFor(sampleTasks(minutes), minutes)
      const items = timelineItems(session)
      let clock = 0
      for (const item of items) {
        expect(item.start).toBe(clock)
        expect(item.minutes).toBeGreaterThanOrEqual(5)
        clock += item.minutes
      }
      expect(clock).toBe(minutes)
      expect(minutesOver(session)).toBe(0)
      expect(items.filter((item) => item.type === 'break')).toHaveLength(minutes > 60 ? 1 : 0)
      expect(items.at(-1).task.title).toBe('Test yourself')
    }
  })

  it('formats start times', () => {
    expect([0, 5, 65].map(formatStart)).toEqual(['0:00', '0:05', '1:05'])
  })
})

describe('checkRequest', () => {
  it.each([14, 241, 30.5, '', 'abc', null, undefined])('rejects %s minutes', (minutes) => {
    expect(checkRequest({ subject: 'a', goal: 'b', minutes }).errors.minutes).toBeTruthy()
  })

  it.each([15, '240'])('accepts %s minutes', (minutes) => {
    expect(checkRequest({ subject: 'a', goal: 'b', minutes }).ok).toBe(true)
  })
})
