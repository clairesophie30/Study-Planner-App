import { cleanup, render, screen } from '@testing-library/react'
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
    expect(screen.getByText('Connect a calendar or choose a file first.')).toBeVisible()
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

  it('plans in another time zone and remembers it', async () => {
    const { user } = await open()
    await addClass(user, 'Physics')
    await user.click(button('Calendar, limits, and runs'))
    await user.selectOptions(screen.getByLabelText('Time zone'), 'Pacific/Kiritimati')
    await user.click(button('Build my schedule'))
    expect(screen.getByText(/^Times are in Line Islands Time/)).toBeVisible()
    expect(stored().settings.timeZone).toBe('Pacific/Kiritimati')
    const hours = stored().week.sessions.map(({ start }) =>
      Number(new Date(start).toLocaleString('en-US', { timeZone: 'Pacific/Kiritimati', hour: 'numeric', hourCycle: 'h23' })),
    )
    expect(hours.length).toBeGreaterThan(0)
    expect(hours.every((hour) => hour >= 9 && hour < 21)).toBe(true)
  })

  it('still opens schedules saved before time zones were added', async () => {
    const { user, unmount } = await open()
    await addClass(user, 'Physics')
    unmount()
    const old = stored()
    delete old.settings.timeZone
    localStorage.setItem(KEY, JSON.stringify(old))
    render(<App />)
    await user.click(button(/^My study schedule/))
    await user.click(button('Build my schedule'))
    expect(screen.getByRole('heading', { name: /^Today/ })).toBeVisible()
  })

  it('points out when the calendar uses another time zone', async () => {
    const { user } = await open({ calendar: false })
    saveCalendar({
      busy: [], until: Date.now() + 60 * 86_400_000, hours: DEFAULT_HOURS, calendarZone: 'Pacific/Kiritimati',
    })
    cleanup()
    render(<App />)
    await user.click(button(/^My study schedule/))
    await addClass(user, 'Physics')
    await user.click(button('Calendar, limits, and runs'))
    expect(screen.getByText(/Your calendar is set to Line Islands Time/)).toBeVisible()
    await user.click(button('Use Line Islands Time'))
    expect(screen.getByLabelText('Time zone')).toHaveValue('Pacific/Kiritimati')
    expect(screen.queryByText(/Your calendar is set to/)).toBeNull()
  })

  describe('with a live calendar', () => {
    const LINK = 'https://calendar.google.com/calendar/ical/me/private-abc/basic.ics'
    const stamp = (ms) => new Date(ms).toISOString().replace(/[-:]|\.\d{3}/g, '')
    const calendarText = (times = []) =>
      [
        'BEGIN:VCALENDAR',
        'VERSION:2.0',
        ...times.flatMap(([start, end], i) => [
          'BEGIN:VEVENT', `UID:${i}`, 'SUMMARY:Private thing', `DTSTART:${stamp(start)}`, `DTEND:${stamp(end)}`, 'END:VEVENT',
        ]),
        'END:VCALENDAR',
      ].join('\r\n')
    const replyWith = (calendar) => async () => ({ ok: true, json: async () => ({ calendar }) })

    afterEach(() => vi.unstubAllGlobals())

    async function connect() {
      vi.stubGlobal('fetch', vi.fn(replyWith(calendarText())))
      const { user, ...view } = await open({ calendar: false })
      await addClass(user, 'Physics')
      await user.click(button('Build my schedule'))
      await user.type(screen.getByLabelText('Secret address in iCal format'), LINK)
      await user.click(button('Connect'))
      expect(await screen.findByText(/^Connected/)).toBeVisible()
      await user.click(button('Build my schedule'))
      expect(await screen.findByText(/^Calendar checked at/)).toBeVisible()
      return { user, ...view }
    }

    it('moves a session that clashes and says so', async () => {
      const { user } = await connect()
      const target = stored().week.sessions.at(-1)
      fetch.mockImplementation(replyWith(calendarText([[target.start, target.end]])))
      await user.click(button('Check now'))
      expect(await screen.findByText(/^Physics moved from/)).toBeVisible()
      expect(stored().week.sessions.some(({ start }) => start === target.start)).toBe(false)
      expect(JSON.stringify({ ...localStorage })).not.toContain('Private thing')
      await user.click(button('Got it'))
      expect(screen.queryByText(/^Physics moved from/)).toBeNull()
    })

    it('checks again when the app opens, and keeps the schedule if that fails', async () => {
      const { user, unmount } = await connect()
      const { week } = stored()
      unmount()
      fetch.mockClear()
      fetch.mockRejectedValue(new TypeError('offline'))
      render(<App />)
      expect(JSON.parse(fetch.mock.calls[0][1].body).url).toBe(LINK)
      await user.click(button(/^My study schedule/))
      expect(await screen.findByText(/Couldn’t check your calendar.*last saved schedule/)).toBeVisible()
      expect(stored().week).toEqual(week)
    })

    it('shows why a link was refused', async () => {
      vi.stubGlobal('fetch', vi.fn(async () => ({ ok: false, json: async () => ({ error: 'Google says no.' }) })))
      const { user } = await open({ calendar: false })
      await addClass(user, 'Physics')
      await user.click(button('Build my schedule'))
      await user.click(button('Connect'))
      expect(screen.getByText('Paste your calendar link first.')).toBeVisible()
      await user.type(screen.getByLabelText('Secret address in iCal format'), LINK)
      await user.click(button('Connect'))
      expect(await screen.findByText('Google says no.')).toBeVisible()
    })
  })
})
