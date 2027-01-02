import { fireEvent, render, screen, within } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.jsx'
import { createSamplePlan } from '../lib/generatePlan.js'
import { savePlans } from '../lib/storage.js'

const LEARNED = 'Cells turn glucose into energy.'
const button = (name) => screen.getByRole('button', { name })
const details = () => within(screen.getByRole('region', { name: 'Task details' }))

async function openPlan() {
  const user = userEvent.setup()
  savePlans([{ id: 'one', plan: createSamplePlan({ subject: 'Biology', goal: 'Pass the quiz', minutes: 60 }) }])
  const view = render(<App />)
  await user.click(button(/Continue plan$/))
  return { user, ...view }
}

async function finishTask(user) {
  await user.click(button('Mark complete'))
  await user.type(screen.getByLabelText('What did you learn?'), LEARNED)
  await user.click(button('Save and finish task'))
}

describe('Plan screen', () => {
  it('creates a sample plan from the form', async () => {
    const user = userEvent.setup()
    render(<App />)
    await user.click(button('Create study session'))
    await user.type(screen.getByLabelText('Subject'), 'Biology')
    await user.type(screen.getByLabelText('Goal'), 'Pass the quiz')
    await user.click(button('90 minutes'))
    await user.click(button('Generate plan'))
    expect(screen.getByRole('heading', { level: 1, name: 'Biology' })).toHaveFocus()
    expect(screen.getByText(/This is a sample plan/)).toBeVisible()
    expect(screen.getByText('0 of 5 done, 90 min')).toBeVisible()
    expect(screen.getByText('Break, 5 min')).toBeVisible()
  })

  it('needs a summary, then unlocks the next task', async () => {
    const { user } = await openPlan()
    await user.click(button('Mark complete'))
    await user.type(screen.getByLabelText('What did you learn?'), 'Too short')
    await user.click(button('Save and finish task'))
    expect(screen.getByText(/You need 11 more/)).toBeVisible()
    expect(screen.getByText('0 of 4 done, 60 min')).toBeVisible()

    await user.type(screen.getByLabelText('What did you learn?'), ' but now it is long enough')
    await user.click(button('Save and finish task'))
    expect(screen.getByText('1 of 4 done, 60 min')).toBeVisible()
    expect(details().getByRole('heading', { name: 'Review the key ideas' })).toHaveFocus()
    expect(button('Mark complete')).toBeVisible()
  })

  it('shows locked tasks without letting them be finished', async () => {
    const { user } = await openPlan()
    await user.click(button(/Test yourself, Locked/))
    expect(details().getByText(/Finish “Write down what you already know” first/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Mark complete' })).toBeNull()
    expect(button('Edit')).toBeVisible()
  })

  it('keeps progress and an unfinished summary after a refresh', async () => {
    const { user, unmount } = await openPlan()
    await finishTask(user)
    await user.click(button('Mark complete'))
    await user.type(screen.getByLabelText('What did you learn?'), 'Half a thought')
    unmount()
    render(<App />)
    expect(screen.getByText('1 of 4 done')).toBeVisible()
    await user.click(button(/Continue plan$/))
    await user.click(button('Mark complete'))
    expect(screen.getByLabelText('What did you learn?')).toHaveValue('Half a thought')
  })

  it('lists every summary when the plan is complete, and can reopen a task', async () => {
    const { user } = await openPlan()
    for (let i = 0; i < 4; i += 1) await finishTask(user)
    expect(screen.getByRole('heading', { name: 'Plan complete' })).toHaveFocus()
    expect(screen.getAllByText(LEARNED).length).toBeGreaterThanOrEqual(4)
    await user.click(button(/Write down what you already know, Done/))
    await user.click(button('Uncheck task'))
    expect(screen.getByText('0 of 4 done, 60 min')).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Plan complete' })).toBeNull()
  })

  it('edits a task and warns when the plan runs over', async () => {
    const { user } = await openPlan()
    await user.click(button('Edit'))
    await user.clear(screen.getByLabelText('Task name'))
    await user.click(button('Save changes'))
    expect(screen.getByText('Enter a task name.')).toBeVisible()
    await user.type(screen.getByLabelText('Task name'), 'Brain dump')
    await user.type(screen.getByLabelText('Exact minutes (optional)'), '55')
    await user.click(button('Save changes'))
    expect(details().getByRole('heading', { name: 'Brain dump' })).toBeVisible()
    expect(screen.getByText(/10 minutes over your 60-minute/)).toBeVisible()
  })

  it('adds, moves, and deletes a task', async () => {
    const { user } = await openPlan()
    await user.click(button('Add task'))
    await user.type(screen.getByLabelText('Task name'), 'Flash cards')
    await user.type(screen.getByLabelText('Steps'), 'Make ten cards.')
    await user.click(button('Add task'))
    expect(screen.getByText('0 of 5 done, 60 min')).toBeVisible()

    await user.click(button('Edit'))
    expect(button('Move down')).toBeDisabled()
    await user.click(button('Move up'))
    expect(button('Move down')).toBeEnabled()

    await user.click(button('Delete task'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Cancel' }))
    expect(button(/Flash cards/)).toBeVisible()
    await user.click(button('Delete task'))
    await user.click(within(screen.getByRole('dialog')).getByRole('button', { name: 'Delete task' }))
    expect(screen.queryByRole('button', { name: /Flash cards/ })).toBeNull()
  })

  it('asks before deleting the plan', async () => {
    const { user } = await openPlan()
    await user.click(button('Delete this plan'))
    await user.click(button('Delete plan'))
    expect(screen.getByRole('heading', { name: 'Ready to study?' })).toBeVisible()
    expect(localStorage).toHaveLength(0)
  })

  it('keeps every plan separate', async () => {
    const { user, unmount } = await openPlan()
    await user.click(button('New plan'))
    expect(screen.getByLabelText('Subject')).toHaveValue('')
    await user.type(screen.getByLabelText('Subject'), 'History')
    await user.type(screen.getByLabelText('Goal'), 'Outline my essay')
    await user.click(button('Generate plan'))
    await finishTask(user)

    unmount()
    render(<App />)
    expect(button(/^Biology 0 of 4 done/)).toBeVisible()
    await user.click(button(/^History 1 of 4 done/))
    expect(screen.getByRole('heading', { level: 1, name: 'History' })).toBeVisible()

    await user.click(button('Delete this plan'))
    await user.click(button('Delete plan'))
    expect(screen.queryByText('History')).toBeNull()
    expect(button(/^Biology 0 of 4 done/)).toBeVisible()
  })

  it('moves a plan to Finished when every task is done', async () => {
    const { user } = await openPlan()
    for (let i = 0; i < 4; i += 1) await finishTask(user)
    await user.click(button('Study Planner, go to home'))
    expect(screen.getByRole('heading', { name: 'Finished' })).toBeVisible()
    expect(screen.queryByRole('heading', { name: 'Your plans' })).toBeNull()
    await user.click(button(/View plan$/))
    expect(screen.getByRole('heading', { name: 'Plan complete' })).toBeVisible()
  })

  it('warns when the browser cannot save', async () => {
    const { user } = await openPlan()
    vi.spyOn(Storage.prototype, 'setItem').mockImplementation(() => {
      throw new Error('full')
    })
    await finishTask(user)
    expect(screen.getByText(/This browser isn’t saving your work/)).toBeVisible()
    vi.restoreAllMocks()
  })

  it('opens Google Calendar and shows the planned time', async () => {
    const { user } = await openPlan()
    const open = vi.spyOn(window, 'open').mockReturnValue(null)
    await user.click(button('Add to calendar'))
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: '2020-01-01' } })
    await user.click(button('Open in Google Calendar'))
    expect(screen.getByText(/hasn’t passed yet/)).toBeVisible()
    expect(open).not.toHaveBeenCalled()

    const year = new Date().getFullYear() + 1
    fireEvent.change(screen.getByLabelText('Date'), { target: { value: `${year}-03-02` } })
    fireEvent.change(screen.getByLabelText('Start time'), { target: { value: '16:00' } })
    await user.click(button('Open in Google Calendar'))
    expect(open.mock.calls[0][0]).toMatch(/^https:\/\/calendar\.google\.com/)
    expect(screen.queryByRole('dialog')).toBeNull()
    expect(screen.getByText(/Planned for .*March 2/)).toBeVisible()

    await user.click(button('Study Planner, go to home'))
    expect(screen.getByText(/Planned for .*March 2/)).toBeVisible()
    open.mockRestore()
  })
})
