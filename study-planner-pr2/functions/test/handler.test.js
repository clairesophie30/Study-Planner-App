// @vitest-environment node
import { createHandler } from '../lib/handler.js'

const good = { subject: 'Biology', minutes: 60, goal: 'Pass the quiz' }

function setup(overrides = {}) {
  const deps = {
    reserve: vi.fn().mockResolvedValue(null),
    createTasks: vi.fn().mockResolvedValue([{ title: 'Review' }]),
    logError: vi.fn(),
    ...overrides,
  }
  async function send({ method = 'POST', body = good, json = true, forwarded } = {}) {
    const res = {
      headers: {},
      set(name, value) { this.headers[name] = value; return this },
      status(code) { this.code = code; return this },
      json(data) { this.data = data; return this },
    }
    const req = { method, body, ip: '9.9.9.9', is: () => json, get: () => forwarded }
    await createHandler(deps)(req, res)
    return res
  }
  return { deps, send }
}

describe('plan function', () => {
  it('returns tasks for a valid request', async () => {
    const { deps, send } = setup()
    const res = await send({ forwarded: '1.2.3.4, 5.6.7.8' })
    expect(res.code).toBe(200)
    expect(res.data.tasks).toHaveLength(1)
    expect(deps.reserve).toHaveBeenCalledWith('1.2.3.4')
  })

  it.each([
    ['GET requests', { method: 'GET' }, 405],
    ['requests that are not JSON', { json: false }, 415],
    ['a missing subject', { body: { ...good, subject: ' ' } }, 400],
    ['a session that is too long', { body: { ...good, minutes: 241 } }, 400],
    ['an empty body', { body: null }, 400],
  ])('rejects %s without calling the AI', async (_name, request, code) => {
    const { deps, send } = setup()
    expect((await send(request)).code).toBe(code)
    expect(deps.reserve).not.toHaveBeenCalled()
    expect(deps.createTasks).not.toHaveBeenCalled()
  })

  it.each(['visitor', 'total'])('stops at the %s limit without calling the AI', async (limit) => {
    const { deps, send } = setup({ reserve: vi.fn().mockResolvedValue(limit) })
    const res = await send()
    expect(res.code).toBe(429)
    expect(res.data.error).toMatch(/sample plan/)
    expect(deps.createTasks).not.toHaveBeenCalled()
  })

  it('hides the details when the AI fails', async () => {
    const { deps, send } = setup({
      createTasks: vi.fn().mockRejectedValue(new Error('secret detail')),
    })
    const res = await send()
    expect(res.code).toBe(502)
    expect(JSON.stringify(res.data)).not.toContain('secret detail')
    expect(deps.logError).toHaveBeenCalled()
  })
})
