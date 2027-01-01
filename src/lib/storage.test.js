import { createSamplePlan } from './generatePlan.js'
import { loadPlan, savePlan } from './storage.js'

const plan = createSamplePlan({ subject: 'Biology', goal: 'Pass', minutes: 60 })

afterEach(() => vi.restoreAllMocks())

describe('saved plan', () => {
  it('comes back the same and can be deleted', () => {
    expect(savePlan(plan)).toBe(true)
    expect(loadPlan()).toEqual(plan)
    savePlan(null)
    expect(loadPlan()).toBeNull()
  })

  it.each(['not json', 'null', '{}', '{"version":1,"subject":"a","goal":"b","sessions":[{"minutes":60,"tasks":[{}]}]}'])(
    'ignores damaged data: %s',
    (text) => {
      localStorage.setItem('study-planner:plan', text)
      expect(loadPlan()).toBeNull()
    },
  )

  it('reports when the browser refuses to save', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    expect(savePlan(plan)).toBe(false)
  })
})
