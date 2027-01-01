import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import WeekCalendar from './WeekCalendar.jsx'

const start = new Date(2027, 0, 4)
const at = (day, hour) => new Date(2027, 0, day, hour).getTime()
const blocks = [
  { id: '1', label: 'Busy', color: '#ccc', start: at(4, 9), end: at(4, 10) },
  { id: '2', label: 'Physics', color: '#000', start: at(5, 11), end: at(5, 12), target: 'item-2' },
]
const original = window.matchMedia

afterEach(() => {
  window.matchMedia = original
})

describe('WeekCalendar', () => {
  it('shows every day when there is room, and only sessions can be clicked', async () => {
    const onSelect = vi.fn()
    render(<WeekCalendar start={start} blocks={blocks} onSelect={onSelect} />)
    expect(screen.getByText('Busy')).toBeVisible()
    await userEvent.click(screen.getByRole('button', { name: /^Physics, Tuesday/ }))
    expect(onSelect).toHaveBeenCalledWith('item-2')
    expect(screen.getAllByRole('button')).toHaveLength(1)
  })

  it('shows one day at a time on a phone', async () => {
    window.matchMedia = () => ({ ...original(), matches: false })
    render(<WeekCalendar start={start} blocks={blocks} dayNote={() => '1 h'} onSelect={() => {}} />)
    expect(screen.getByText('Busy')).toBeVisible()
    expect(screen.queryByText('Physics')).toBeNull()
    await userEvent.click(screen.getByRole('button', { name: /^Tue 5/ }))
    expect(screen.getByText('Physics')).toBeVisible()
    expect(screen.queryByText('Busy')).toBeNull()
  })
})
