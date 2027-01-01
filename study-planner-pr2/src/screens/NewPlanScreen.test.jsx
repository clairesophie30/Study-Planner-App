import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import NewPlanScreen from './NewPlanScreen.jsx'

const form = { subject: 'Biology', minutes: '30', goal: 'Pass the quiz' }
const task = { title: 'Draw a cell', size: 'medium', steps: ['Draw.', 'Label.'], doneWhen: 'done.' }

function setup(fetchImpl) {
  vi.stubGlobal('fetch', vi.fn(fetchImpl))
  const onPlan = vi.fn()
  const view = render(<NewPlanScreen form={form} onChange={() => {}} onPlan={onPlan} live />)
  return { user: userEvent.setup(), onPlan, ...view }
}

afterEach(() => vi.unstubAllGlobals())

describe('live AI', () => {
  it('sends the form and returns an AI plan', async () => {
    const { user, onPlan } = setup(async () => ({
      ok: true,
      json: async () => ({ tasks: [task, task, task] }),
    }))
    await user.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(JSON.parse(fetch.mock.calls[0][1].body)).toEqual({ ...form, minutes: 30 })
    expect(onPlan.mock.calls[0][0].source).toBe('ai')
  })

  it('shows the limit message and offers a sample plan', async () => {
    const { user, onPlan } = setup(async () => ({
      ok: false,
      json: async () => ({ error: 'No AI plans left today.' }),
    }))
    await user.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('No AI plans left today.')
    expect(onPlan).not.toHaveBeenCalled()
    await user.click(screen.getByRole('button', { name: 'Use a sample plan' }))
    expect(onPlan.mock.calls[0][0].source).toBe('sample')
  })

  it('explains a connection problem', async () => {
    const { user } = setup(async () => {
      throw new TypeError('Failed to fetch')
    })
    await user.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(await screen.findByRole('alert')).toHaveTextContent('Couldn’t reach the AI')
  })

  it('blocks a second click and cancels when the student leaves', async () => {
    const { user, unmount } = setup(() => new Promise(() => {}))
    await user.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(screen.getByRole('button', { name: 'Making your plan…' })).toBeDisabled()
    unmount()
    expect(fetch.mock.calls[0][1].signal.aborted).toBe(true)
  })
})
