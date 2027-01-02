import { createSamplePlan } from './generatePlan.js'
import { loadPlans, savePlans } from './storage.js'

const plan = createSamplePlan({ subject: 'Biology', goal: 'Pass', minutes: 60 })
const other = createSamplePlan({ subject: 'History', goal: 'Outline', minutes: 30 })
const both = [{ id: 'a', plan }, { id: 'b', plan: other }]

afterEach(() => vi.restoreAllMocks())

describe('saved plans', () => {
  it('come back the same and can be deleted', () => {
    expect(savePlans(both)).toBe(true)
    expect(loadPlans()).toEqual(both)
    savePlans([])
    expect(loadPlans()).toEqual([])
    expect(localStorage).toHaveLength(0)
  })

  it('bring along the single plan from earlier versions', () => {
    const old = structuredClone(plan)
    delete old.sessions[0].startsAt
    delete old.sessions[0].eventId
    localStorage.setItem('study-planner:plan', JSON.stringify(old))
    expect(loadPlans()).toEqual([{ id: 'first', plan: old }])
    savePlans([...loadPlans(), both[1]])
    expect(loadPlans()).toHaveLength(2)
    expect(localStorage).toHaveLength(1)
  })

  it('skip a damaged plan without losing the others', () => {
    const broken = structuredClone(plan)
    broken.sessions[0].startsAt = 'soon'
    savePlans([{ id: 'x', plan: broken }, both[1]])
    expect(loadPlans()).toEqual([both[1]])
  })

  it.each(['not json', 'null', '{}', '{"plans":5}', '{"plans":[null,{"id":"a"}]}'])(
    'ignore damaged data: %s',
    (text) => {
      localStorage.setItem('study-planner:plans', text)
      expect(loadPlans()).toEqual([])
    },
  )

  it('report when the browser refuses to save', () => {
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    expect(savePlans(both)).toBe(false)
  })
})
