import { render, screen } from '@testing-library/react'
import userEvent from '@testing-library/user-event'
import SyllabusImport from './SyllabusImport.jsx'

vi.mock('../lib/pdf.js', () => ({ openPdf: vi.fn(async () => ['Midterm February 3. '.repeat(5)]) }))

const button = (name) => screen.getByRole('button', { name })
const ITEMS = [
  { type: 'exam', title: 'Midterm', date: '2027-02-03' },
  { type: 'assignment', title: 'Lab report', date: null },
]

function setup({ course = { id: 'a', name: 'Physics' }, reply = { ok: true, json: async () => ({ items: ITEMS }) } } = {}) {
  vi.stubGlobal('fetch', vi.fn(async () => reply))
  const onSave = vi.fn()
  render(<SyllabusImport course={course} onSave={onSave} onCancel={() => {}} live />)
  return { user: userEvent.setup(), onSave }
}

afterEach(() => vi.unstubAllGlobals())

describe('SyllabusImport', () => {
  it('reads pasted text without sending contact details, and saves only what is checked', async () => {
    const { user, onSave } = setup()
    await user.click(screen.getByLabelText('Or paste the text'))
    await user.paste('Email me at prof@school.edu. The midterm is on February 3, 2027.')
    await user.click(button('Read pasted text'))
    expect(await screen.findByLabelText('Keep Midterm')).toBeChecked()
    expect(fetch.mock.calls[0][1].body).not.toContain('prof@school.edu')
    expect(screen.getByLabelText('Keep Lab report')).not.toBeChecked()
    await user.click(button('Save to my class'))
    expect(onSave).toHaveBeenCalledWith([ITEMS[0]])
  })

  it('asks for a date before saving a checked item without one', async () => {
    const { user, onSave } = setup()
    const file = new File(['pdf'], 'syllabus.pdf', { type: 'application/pdf' })
    file.arrayBuffer = async () => new ArrayBuffer(8)
    await user.upload(screen.getByLabelText('Choose syllabus PDF'), file)
    await user.click(await screen.findByLabelText('Keep Lab report'))
    await user.click(button('Save to my class'))
    expect(screen.getByText('Choose a date, or uncheck this.')).toBeVisible()
    expect(onSave).not.toHaveBeenCalled()
  })

  it('shows why reading failed', async () => {
    const { user } = setup({ reply: { ok: false, json: async () => ({ error: 'No more today.' }) } })
    await user.click(button('Read pasted text'))
    expect(await screen.findByText(/Paste more of the syllabus/)).toBeVisible()
    await user.click(screen.getByLabelText('Or paste the text'))
    await user.paste('The midterm is on February 3, 2027, in the usual room.')
    await user.click(button('Read pasted text'))
    expect(await screen.findByText('No more today.')).toBeVisible()
  })

  it('opens saved dates for editing, and lets dates be added by hand', async () => {
    const { user, onSave } = setup({ course: { id: 'a', name: 'Physics', syllabus: [ITEMS[0]] } })
    await user.click(button('Add an assignment'))
    await user.type(screen.getByLabelText('Name of New assignment'), 'Essay')
    await user.type(screen.getByLabelText('Date of Essay'), '2027-01-10')
    await user.click(button('Save to my class'))
    expect(onSave).toHaveBeenCalledWith([{ type: 'assignment', title: 'Essay', date: '2027-01-10' }, ITEMS[0]])
    expect(fetch).not.toHaveBeenCalled()
  })
})
