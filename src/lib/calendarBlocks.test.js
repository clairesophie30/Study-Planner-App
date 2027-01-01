import { matchClass, placeOnDay, subtractTimes, visibleHours, weekDays } from './calendarBlocks.js'

const classes = [
  { id: 'a', name: 'Measurement and Analysis with Thermal Science' },
  { id: 'b', name: 'Mechanical Engineering Computation' },
  { id: 'c', name: 'Project Management' },
]
const at = (day, hour, minute = 0) => new Date(2027, 0, day, hour, minute).getTime()

describe('matchClass', () => {
  it.each([
    ['Measurements and Analysis', 'a'],
    ['Computation', 'b'],
    ['COMPUTATION lab', 'b'],
    ['Engineering Project Management', 'c'],
    ['Dentist', null],
    ['Project party', null],
    ['Lab', null],
    ['', null],
  ])('%s matches %s', (name, id) => {
    expect(matchClass(name, classes)).toBe(id)
  })
})

describe('calendar layout', () => {
  const [monday, tuesday] = weekDays(new Date(2027, 0, 4, 15))

  it('takes class times out of busy times', () => {
    expect(subtractTimes([[0, 10], [20, 30]], [[0, 3], [5, 6], [18, 40]])).toEqual([[3, 5], [6, 10]])
  })

  it('splits an overnight event across two days', () => {
    const block = { start: at(4, 22), end: at(5, 1, 30) }
    expect(placeOnDay(block, monday)).toEqual({ top: 22 * 60, bottom: 24 * 60 })
    expect(placeOnDay(block, tuesday)).toEqual({ top: 0, bottom: 90 })
    expect(placeOnDay({ start: at(5, 0), end: at(5, 1) }, monday)).toBeNull()
  })

  it('shows only the hours that are used', () => {
    const block = (from, to) => ({ start: from, end: to })
    expect(visibleHours([block(at(4, 8, 30), at(4, 10)), block(at(5, 13), at(5, 18, 15))], [monday, tuesday])).toEqual({
      first: 8,
      last: 19,
    })
    expect(visibleHours([], [monday])).toEqual({ first: 9, last: 17 })
    expect(visibleHours([block(at(4, 0), at(5, 0))], [monday])).toEqual({ first: 6, last: 24 })
    expect(visibleHours([block(at(4, 23), at(5, 0))], [monday])).toEqual({ first: 20, last: 24 })
  })
})
