// @vitest-environment node
import { buildSyllabusRequest, createSyllabusHandler, readItems, requestItems } from '../lib/syllabus.js'

const text = 'Midterm 1 is on February 3, 2027. Problem set 1 is due January 15.'
const reply = (items) => ({
  output: [{ type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ items }) }] }],
})

describe('reading the AI reply', () => {
  it('blanks dates that are not real and drops broken items', () => {
    const items = readItems(
      reply([
        { type: 'exam', title: ' Midterm ', date: '2027-02-03' },
        { type: 'exam', title: 'Final', date: '2027-02-30' },
        { type: 'assignment', title: 'Lab', date: 'next week' },
        { type: 'party', title: 'Party', date: '2027-01-01' },
        { type: 'topic', title: ' ', date: null },
      ]),
    )
    expect(items).toEqual([
      { type: 'exam', title: 'Midterm', date: '2027-02-03' },
      { type: 'exam', title: 'Final', date: null },
      { type: 'assignment', title: 'Lab', date: null },
    ])
  })

  it('fails on a reply without items', () => {
    expect(() => readItems(reply('nope'))).toThrow()
    expect(() => readItems({ output: [] })).toThrow()
  })

  it('sends the syllabus as data, apart from the instructions', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: true, json: async () => reply([]) })
    await requestItems({ className: 'Physics', today: '2027-01-02', text }, 'fake-key', fetchImpl)
    const body = JSON.parse(fetchImpl.mock.calls[0][1].body)
    expect(JSON.parse(body.input).text).toBe(text)
    expect(body.instructions).not.toContain(text)
    expect(buildSyllabusRequest({}).store).toBe(false)
  })
})

describe('syllabus function', () => {
  async function send({ body = { className: 'Physics', text }, method = 'POST', json = true, ...deps } = {}) {
    const all = {
      reserve: vi.fn().mockResolvedValue(null),
      readSyllabus: vi.fn().mockResolvedValue([]),
      logError: vi.fn(),
      ...deps,
    }
    const res = {
      set() { return this },
      status(code) { this.code = code; return this },
      json(data) { this.data = data; return this },
    }
    await createSyllabusHandler(all)({ method, body, ip: '1.1.1.1', is: () => json, get: () => undefined }, res)
    return { res, ...all }
  }

  it('returns items', async () => {
    const { res, readSyllabus } = await send()
    expect(res.code).toBe(200)
    expect(readSyllabus.mock.calls[0][0].today).toMatch(/^\d{4}-\d{2}-\d{2}$/)
  })

  it.each([
    [{ method: 'GET' }, 405],
    [{ json: false }, 415],
    [{ body: null }, 400],
    [{ body: { text: 'short' } }, 400],
    [{ body: { text: 'a'.repeat(60_001) } }, 400],
    [{ reserve: async () => 'visitor' }, 429],
  ])('stops %# before using AI', async (change, code) => {
    const { res, readSyllabus } = await send(change)
    expect(res.code).toBe(code)
    expect(readSyllabus).not.toHaveBeenCalled()
  })

  it('hides the details when the AI fails', async () => {
    const { res } = await send({ readSyllabus: async () => { throw new Error('secret detail') } })
    expect(res.code).toBe(502)
    expect(JSON.stringify(res.data)).not.toContain('secret detail')
  })
})
