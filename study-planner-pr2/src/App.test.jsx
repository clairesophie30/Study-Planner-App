import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from './App.jsx'

async function openForm() {
  const user = userEvent.setup()
  render(<App />)
  await user.click(screen.getByRole('button', { name: 'Create study session' }))
  return user
}

describe('Home screen', () => {
  it('opens first', () => {
    render(<App />)
    expect(screen.getByRole('heading', { name: 'Ready to study?' })).toBeVisible()
  })

  it('shows past sessions and settings as unavailable', () => {
    render(<App />)
    expect(screen.getByRole('button', { name: 'Past sessions Coming soon' })).toBeDisabled()
    expect(screen.getByRole('button', { name: 'Settings Coming soon' })).toBeDisabled()
  })
})

describe('New plan screen', () => {
  it('opens from home with all three questions', async () => {
    await openForm()
    expect(screen.getByLabelText('Subject')).toBeVisible()
    expect(screen.getByRole('group', { name: 'Time for this session' })).toBeVisible()
    expect(screen.getByLabelText('Goal')).toBeVisible()
  })

  it('accepts a subject and a goal', async () => {
    const user = await openForm()
    await user.type(screen.getByLabelText('Subject'), 'Biology')
    await user.type(screen.getByLabelText('Goal'), 'Pass the quiz')
    expect(screen.getByLabelText('Subject')).toHaveValue('Biology')
    expect(screen.getByLabelText('Goal')).toHaveValue('Pass the quiz')
  })

  it('fills in the minutes from a quick button', async () => {
    const user = await openForm()
    await user.click(screen.getByRole('button', { name: '90 minutes' }))
    expect(screen.getByRole('spinbutton')).toHaveValue(90)
    expect(screen.getByRole('button', { name: '90 minutes' })).toHaveAttribute('aria-pressed', 'true')
    expect(screen.getByRole('button', { name: '60 minutes' })).toHaveAttribute('aria-pressed', 'false')
  })

  it('clears the quick buttons when a custom time is typed', async () => {
    const user = await openForm()
    await user.clear(screen.getByRole('spinbutton'))
    await user.type(screen.getByRole('spinbutton'), '85')
    for (const option of [30, 60, 90, 120]) {
      expect(screen.getByRole('button', { name: `${option} minutes` })).toHaveAttribute('aria-pressed', 'false')
    }
  })

  it('explains what is missing and moves to the first problem', async () => {
    const user = await openForm()
    await user.clear(screen.getByRole('spinbutton'))
    await user.click(screen.getByRole('button', { name: 'Generate plan' }))
    expect(screen.getByText('Enter the subject you’re studying.')).toBeVisible()
    expect(screen.getByText('Enter a whole number from 15 to 240 minutes.')).toBeVisible()
    expect(screen.getByText('Enter what you want to get done.')).toBeVisible()
    expect(screen.getByLabelText('Subject')).toHaveFocus()
  })

  it('returns home from the header', async () => {
    const user = await openForm()
    await user.click(screen.getByRole('button', { name: 'Study Planner, go to home' }))
    expect(screen.getByRole('heading', { name: 'Ready to study?' })).toBeVisible()
  })
})

describe('Plan screen', () => {
  async function openPlan() {
    const user = await openForm()
    await user.type(screen.getByLabelText('Subject'), 'Biology')
    await user.type(screen.getByLabelText('Goal'), 'Pass the quiz')
    await user.click(screen.getByRole('button', { name: '90 minutes' }))
    await user.click(screen.getByRole('button', { name: 'Generate plan' }))
    return user
  }

  it('shows a labeled sample plan with tasks, steps, and a break', async () => {
    await openPlan()
    expect(screen.getByRole('heading', { level: 1, name: 'Biology' })).toHaveFocus()
    expect(screen.getByText(/This is a sample plan/)).toBeVisible()
    expect(screen.getAllByRole('heading', { level: 2 })).toHaveLength(5)
    expect(screen.getAllByText('Done when:')).toHaveLength(5)
    expect(screen.getByText('Break, 5 min')).toBeVisible()
  })

  it('keeps the answers when changing details', async () => {
    const user = await openPlan()
    await user.click(screen.getByRole('button', { name: 'Change details' }))
    expect(screen.getByLabelText('Subject')).toHaveValue('Biology')
    expect(screen.getByRole('spinbutton')).toHaveValue(90)
  })

  it('clears the answers for a new plan', async () => {
    const user = await openPlan()
    await user.click(screen.getByRole('button', { name: 'Start a new plan' }))
    expect(screen.getByLabelText('Subject')).toHaveValue('')
  })
})
