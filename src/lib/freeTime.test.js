import { loadCalendar, removeCalendar, saveCalendar } from './calendarStorage.js'
import { DEFAULT_HOURS, checkHours, findOpenTimes, rankTimes } from './freeTime.js'

// Monday, January 4, 2027, in local time.
const at = (day, hour, minute = 0) => new Date(2027, 0, day, hour, minute).getTime()
const now = new Date(at(4, 7))
const find = (change = {}) =>
  findOpenTimes({ busy: [], minutes: 60, hours: DEFAULT_HOURS, now, ...change })
const monday = [[at(4, 10), at(4, 11, 30)], [at(4, 14), at(4, 15, 30)]]

describe('findOpenTimes', () => {
  it('leaves the gap around events and explains each time', () => {
    const times = find({ busy: monday }).filter(({ day }) => day === at(4, 0))
    expect(times.map(({ start, kind }) => [start, kind])).toEqual([
      [at(4, 11, 45), 'between'],
      [at(4, 12, 45), 'between'],
      [at(4, 15, 45), 'after'],
      [at(4, 16, 45), 'after'],
      [at(4, 17, 45), 'after'],
      [at(4, 18, 45), 'after'],
      [at(4, 19, 45), 'after'],
    ])
  })

  it('never overlaps an event or its gap, leaves study hours, or starts in the past', () => {
    const busy = []
    for (let day = 4; day < 12; day += 1) {
      busy.push([at(day, 8 + (day % 3), 20), at(day, 11, 5)], [at(day, 13, 10), at(day, 15, 50 - day)])
    }
    for (const minutes of [15, 47, 60, 125, 240]) {
      for (const hour of [7, 12, 20]) {
        const time = new Date(at(4, hour, 7))
        for (const { start, end } of find({ busy, minutes, now: time })) {
          expect(start).toBeGreaterThanOrEqual(time.getTime())
          expect(end - start).toBe(minutes * 60_000)
          expect(new Date(start).getHours()).toBeGreaterThanOrEqual(9)
          expect(end).toBeLessThanOrEqual(new Date(start).setHours(21, 0, 0, 0))
          for (const [from, to] of busy) {
            expect(end + 15 * 60_000 <= from || start - 15 * 60_000 >= to).toBe(true)
          }
        }
      }
    }
  })

  it('looks 7 days ahead and returns nothing when every day is full', () => {
    expect(new Set(find().map(({ day }) => day)).size).toBe(7)
    expect(find({ busy: [[at(3, 0), at(20, 0)]] })).toEqual([])
  })
})

describe('rankTimes', () => {
  it('starts with three different days and prefers time between classes', () => {
    const options = find({ busy: monday })
    const ranked = rankTimes(options)
    expect(ranked.slice(0, 3).map(({ start }) => start)).toEqual([at(4, 11, 45), at(5, 9), at(6, 9)])
    expect(ranked).toHaveLength(options.length)
    expect(new Set(ranked).size).toBe(options.length)
  })
})

describe('checkHours', () => {
  it.each([
    [{ earliest: '' }, /Choose the earliest/],
    [{ earliest: '21:00', latest: '09:00' }, /must be after/],
    [{ earliest: '20:30' }, /at least 60 minutes/],
    [{ gap: 500 }, /gap/],
  ])('rejects %o', (change, message) => {
    expect(checkHours({ ...DEFAULT_HOURS, ...change }, 60)).toMatch(message)
  })
})

describe('saved calendar', () => {
  const calendar = { busy: monday, until: at(40, 0), hours: DEFAULT_HOURS }

  it('comes back, expires, and can be removed', () => {
    saveCalendar(calendar)
    expect(loadCalendar(now.getTime())).toMatchObject(calendar)
    expect(loadCalendar(at(39, 0))).toBeNull()
    removeCalendar()
    expect(loadCalendar(now.getTime())).toBeNull()
  })

  it('ignores damaged data', () => {
    localStorage.setItem('study-planner:busy-times', '{"version":1,"busy":[["a"]]}')
    expect(loadCalendar(now.getTime())).toBeNull()
  })
})
