import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.jsx'
import { saveCalendar } from '../lib/calendarStorage.js'
import { DEFAULT_HOURS } from '../lib/freeTime.js'

const KEY = 'study-planner:schedule'
const button = (name) => screen.getByRole('button', { name })
const stored = () => JSON.parse(localStorage.getItem(KEY))

async function addClass(user, name) {
  await user.click(button('Add a class'))
  await user.type(screen.getByLabelText('Class name'), name)
  await user.click(button('Save class'))
}

async function open({ calendar = true } = {}) {
  const user = userEvent.setup()
  if (calendar) {
    saveCalendar({ busy: [], until: Date.now() + 60 * 86_400_000, hours: DEFAULT_HOURS })
  }
  const view = render(<App />)
  await user.click(button(/^My study schedule/))
  return { user, ...view }
}

describe('My study schedule', () => {
  it('adds, edits, and deletes a class', async () => {
    const { user } = await open()
    await user.click(button('Add a class'))
    await user.click(button('Save class'))
    expect(screen.getByText('Enter the class name.')).toBeVisible()
    await user.type(screen.getByLabelText('Class name'), 'Physics')
    await user.click(screen.getByLabelText('hard'))
    expect(screen.getByText(/Suggested: 10/)).toBeVisible()
    await user.click(button('Save class'))

    await user.click(button(/Physics.*10 h/))
    await user.type(screen.getByLabelText(/Hours a week/), '6')
    await user.click(button('Save class'))
    expect(button(/Physics.*6 h/)).toBeVisible()

    await user.click(button(/Physics/))
    await user.click(button('Delete class'))
    await user.click(screen.getAllByRole('button', { name: 'Delete class' }).at(-1))
    expect(screen.queryByText('Physics')).toBeNull()
  })

  it('asks for a calendar before building', async () => {
    const { user } = await open({ calendar: false })
    await addClass(user, 'Physics')
    await user.click(button('Build my schedule'))
    expect(screen.getByRole('heading', { name: 'Plan around your week' })).toHaveFocus()
    await user.click(button('Build my schedule'))
    expect(screen.getByText('Choose your calendar file first.')).toBeVisible()
  })

  it('builds a week, keeps it after a refresh, and shows the next session on Home', async () => {
    const { user, unmount } = await open()
    await addClass(user, 'Physics')
    await addClass(user, 'History')
    await user.click(button('Calendar, limits, and runs'))
    await user.selectOptions(screen.getByLabelText('Runs a week'), '2')
    await user.click(button('Build my schedule'))
    expect(screen.getByRole('heading', { name: 'My study schedule' })).toHaveFocus()
    expect(screen.getByRole('heading', { name: /^Today/ })).toBeVisible()
    expect(stored().week.runs).toHaveLength(2)
    const { week } = stored()

    unmount()
    render(<App />)
    expect(button(/My study schedule Next: (Physics|History)/)).toBeVisible()
    await user.click(button(/^My study schedule/))
    expect(stored().week).toEqual(week)
  })

  it('offers an update after a class changes', async () => {
    const { user } = await open()
    await addClass(user, 'Physics')
    await user.click(button('Build my schedule'))
    await user.click(button('My classes'))
    await addClass(user, 'History')
    await user.click(button('Study Planner, go to home'))
    await user.click(button(/^My study schedule/))
    await user.click(button('Update my schedule'))
    expect(screen.queryByText(/Something changed/)).toBeNull()
    expect(screen.getAllByText('History').length).toBeGreaterThan(1)
  })

  it('builds a new week when the old one ends', async () => {
    const { user, unmount } = await open()
    await addClass(user, 'Physics')
    await user.click(button('Build my schedule'))
    unmount()
    const old = stored()
    old.week.start -= 8 * 86_400_000
    localStorage.setItem(KEY, JSON.stringify(old))
    render(<App />)
    await user.click(button(/^My study schedule/))
    expect(await screen.findByRole('heading', { name: /^Today/ })).toBeVisible()
    expect(new Date(stored().week.start).toDateString()).toBe(new Date().toDateString())
  })

  it('starts fresh when saved data is damaged', async () => {
    localStorage.setItem(KEY, '{"version":1,"classes":[{"id":1}]}')
    await open()
    expect(screen.getByRole('heading', { name: 'My classes' })).toBeVisible()
  })
})
