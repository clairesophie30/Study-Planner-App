import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.jsx'
import { saveCalendar } from '../lib/calendarStorage.js'
import { DEFAULT_HOURS } from '../lib/freeTime.js'

const LEARNED = 'Stress is force over area.'
const button = (name) => screen.getByRole('button', { name })
const stored = () => JSON.parse(localStorage.getItem('study-planner:schedule'))
const listed = () => screen.getAllByRole('button', { name: /^Physics \d/ })

async function openSchedule() {
  const user = userEvent.setup()
  saveCalendar({ busy: [], until: Date.now() + 60 * 86_400_000, hours: DEFAULT_HOURS })
  const view = render(<App />)
  await user.click(button(/^My study schedule/))
  await user.click(button('Add a class'))
  await user.type(screen.getByLabelText('Class name'), 'Physics')
  await user.click(button('Save class'))
  await user.click(button('Build my schedule'))
  return { user, ...view }
}

const typeGoal = (user) => user.type(screen.getByLabelText('What do you want to get done?'), 'Problem set 2')

describe('study sessions', () => {
  it('opens from the calendar, needs a goal, and goes back', async () => {
    const { user } = await openSchedule()
    await user.click(screen.getAllByRole('button', { name: /^Physics, / })[0])
    expect(screen.getByRole('heading', { level: 1, name: 'Physics' })).toHaveFocus()
    await user.click(button(/^Make me a plan/))
    expect(screen.getByText('Enter what you want to get done.')).toBeVisible()
    await user.click(button('Back to schedule'))
    expect(screen.getByRole('heading', { name: 'My study schedule' })).toBeVisible()
  })

  it('keeps a separate plan for each session, even after a refresh', async () => {
    const { user, unmount } = await openSchedule()
    await user.click(listed()[0])
    await typeGoal(user)
    await user.click(button(/^Make me a plan/))
    expect(screen.getByText(/0 of 4 done, 60 min/)).toBeVisible()
    expect(screen.queryByRole('button', { name: 'Find a time' })).toBeNull()
    await user.click(button('Mark complete'))
    await user.type(screen.getByLabelText('What did you learn?'), LEARNED)
    await user.click(button('Save and finish task'))

    unmount()
    render(<App />)
    await user.click(button(/^My study schedule/))
    expect(listed()[0]).toHaveTextContent('1 of 4 tasks done')
    expect(listed()[1]).toHaveTextContent('Open')
    await user.click(listed()[0])
    expect(screen.getByText(/1 of 4 done, 60 min/)).toBeVisible()
  })

  it('finishes a session without tasks and counts the hour', async () => {
    const { user } = await openSchedule()
    await user.click(listed()[0])
    await typeGoal(user)
    await user.click(button(/^Study my own way/))
    await user.click(button('Finish session'))
    expect(screen.getByText(/You need 20 more/)).toBeVisible()
    await user.type(screen.getByLabelText('What did you learn?'), LEARNED)
    await user.click(button('Finish session'))
    expect(screen.getByRole('heading', { name: 'Session done' })).toBeVisible()
    await user.click(button('Back to schedule'))
    expect(screen.getByText(/, 1 of \d+ hours done/)).toBeVisible()
    expect(listed()[0]).toHaveTextContent('✓ Done')
  })

  it('asks before starting over', async () => {
    const { user } = await openSchedule()
    await user.click(listed()[0])
    await typeGoal(user)
    await user.click(button(/^Study my own way/))
    await user.type(screen.getByLabelText('What did you learn?'), 'Some notes')
    await user.click(button('Start over'))
    await user.click(button('Cancel'))
    expect(screen.getByLabelText('What did you learn?')).toHaveValue('Some notes')
    await user.click(button('Start over'))
    await user.click(screen.getAllByRole('button', { name: 'Start over' }).at(-1))
    expect(screen.getByLabelText('What do you want to get done?')).toHaveValue('Problem set 2')
  })

  it('keeps started sessions when the schedule is rebuilt, and saves older ones', async () => {
    const { user, unmount } = await openSchedule()
    await user.click(listed()[0])
    await typeGoal(user)
    await user.click(button(/^Study my own way/))
    await user.click(button('Back to schedule'))
    await user.click(button('Calendar, limits, and runs'))
    await user.click(button('Build my schedule'))
    expect(stored().week.sessions.filter(({ own }) => own)).toHaveLength(1)
    expect(stored().history).toEqual([])

    unmount()
    const old = stored()
    const shift = 8 * 86_400_000
    old.week.start -= shift
    old.week.sessions.forEach((session) => {
      session.start -= shift
      session.end -= shift
    })
    localStorage.setItem('study-planner:schedule', JSON.stringify(old))
    render(<App />)
    await user.click(button(/^My study schedule/))
    expect(stored().history).toMatchObject([{ goal: 'Problem set 2', className: 'Physics' }])
  })
})
