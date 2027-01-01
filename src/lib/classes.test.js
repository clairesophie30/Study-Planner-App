import { checkClass, daysToExam, suggestedHours } from './classes.js'

const now = new Date(2027, 0, 4, 22)
const make = (change) => ({ credits: 4, difficulty: 'medium', confidence: 'medium', examDate: null, hours: null, ...change })

describe('suggestedHours', () => {
  it.each([
    [{}, 8],
    [{ difficulty: 'hard' }, 10],
    [{ difficulty: 'easy', confidence: 'high' }, 4],
    [{ difficulty: 'hard', confidence: 'low', examDate: '2027-01-11' }, 14],
    [{ examDate: '2027-01-18' }, 10],
    [{ examDate: '2027-01-19' }, 8],
    [{ examDate: '2027-01-03' }, 8],
    [{ credits: 1, difficulty: 'hard' }, 2.5],
  ])('%o gives %s hours', (change, hours) => {
    expect(suggestedHours(make(change), now)).toBe(hours)
  })

  it('counts days correctly when the clocks change', () => {
    expect(daysToExam({ examDate: '2027-03-15' }, new Date(2027, 2, 13, 23))).toBe(2)
  })
})

describe('checkClass', () => {
  const draft = { ...make(), name: ' Physics ', credits: '4', examDate: '', hours: '' }
  it('cleans up the form', () => {
    expect(checkClass(draft).value).toMatchObject({ name: 'Physics', credits: 4, examDate: null, hours: null })
  })
  it.each([
    ['name', { name: ' ' }],
    ['credits', { credits: '0' }],
    ['credits', { credits: '' }],
    ['hours', { hours: '0' }],
    ['hours', { hours: '41' }],
  ])('rejects a bad %s', (field, change) => {
    expect(checkClass({ ...draft, ...change }).errors[field]).toBeTruthy()
  })
})
