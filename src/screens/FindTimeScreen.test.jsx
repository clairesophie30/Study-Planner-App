import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import App from '../App.jsx'
import { createSamplePlan } from '../lib/generatePlan.js'
import { savePlans } from '../lib/storage.js'

const button = (name) => screen.getByRole('button', { name })
const stamp = (date) => date.toISOString().replace(/[-:]|\.\d{3}/g, '')

// A class tomorrow from noon to 1 PM, in local time.
function classFile() {
  const start = new Date()
  start.setDate(start.getDate() + 1)
  start.setHours(12, 0, 0, 0)
  const end = new Date(start.getTime() + 3_600_000)
  const text = `BEGIN:VCALENDAR\r\nVERSION:2.0\r\nBEGIN:VEVENT\r\nUID:1\r\nSUMMARY:Private class\r\nDTSTART:${stamp(start)}\r\nDTEND:${stamp(end)}\r\nEND:VEVENT\r\nEND:VCALENDAR\r\n`
  const file = new File([text], 'classes.ics', { type: 'text/calendar' })
  // jsdom files can't be read as bytes on their own.
  file.arrayBuffer = async () => new TextEncoder().encode(text).buffer
  return file
}

async function openFinder() {
  const user = userEvent.setup()
  savePlans([{ id: 'one', plan: createSamplePlan({ subject: 'Biology', goal: 'Pass', minutes: 60 }) }])
  render(<App />)
  await user.click(button(/Continue plan$/))
  await user.click(button('Find a time'))
  return user
}

describe('Find a time', () => {
  it('needs a calendar first', async () => {
    const user = await openFinder()
    await user.click(button('Find open times'))
    expect(screen.getByText('Connect a calendar or choose a file first.')).toBeVisible()
  })

  it('explains a file it cannot read', async () => {
    const user = await openFinder()
    const bad = new File(['hi'], 'bad.ics')
    bad.arrayBuffer = async () => new TextEncoder().encode('hi').buffer
    await user.upload(screen.getByLabelText('Choose calendar file'), bad)
    expect(await screen.findByText(/isn’t a calendar/)).toBeVisible()
  })

  it('suggests times, saves the choice, and remembers only busy times', async () => {
    const user = await openFinder()
    await user.upload(screen.getByLabelText('Choose calendar file'), classFile())
    expect(await screen.findByText('classes.ics is ready.')).toBeVisible()
    await user.click(button('Find open times'))

    expect(screen.getByRole('heading', { name: 'Open times for Biology' })).toHaveFocus()
    const choices = screen.getAllByRole('button', { name: /^Choose / })
    expect(choices).toHaveLength(3)
    await user.click(button('Show more times'))
    expect(screen.getAllByRole('button', { name: /^Choose / })).toHaveLength(8)
    expect(JSON.stringify({ ...localStorage })).not.toContain('Private class')

    await user.click(choices[1])
    expect(screen.getByText(/^Planned for/)).toBeVisible()
    await user.click(button('Find another time'))
    expect(screen.getByRole('heading', { name: 'Open times for Biology' })).toBeVisible()
  })

  it('removes the saved calendar', async () => {
    const user = await openFinder()
    await user.upload(screen.getByLabelText('Choose calendar file'), classFile())
    await screen.findByText('classes.ics is ready.')
    await user.click(button('Find open times'))
    await user.click(button('Change calendar or hours'))
    await user.click(button('Remove my calendar'))
    expect(localStorage.getItem('study-planner:busy-times')).toBeNull()
    await user.click(button('Find a time'))
    expect(screen.getByRole('heading', { name: 'Find time to study' })).toBeVisible()
  })
})
