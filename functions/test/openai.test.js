// @vitest-environment node
import { buildRequest, readTasks, requestTasks } from '../lib/openai.js'

const input = { subject: 'Biology', minutes: 30, goal: 'Pass the quiz' }
const task = { title: 'Review', size: 'small', steps: ['Read.', 'Write.'], doneWhen: 'you can.' }
const reply = (tasks) => ({
  output: [
    { type: 'reasoning' },
    { type: 'message', content: [{ type: 'output_text', text: JSON.stringify({ tasks }) }] },
  ],
})

describe('OpenAI request', () => {
  it('asks for the right number of tasks and keeps the key out of the body', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({
      ok: true,
      json: async () => reply([task, task, task]),
    })
    expect(await requestTasks(input, 'fake-key\n', fetchImpl)).toHaveLength(3)
    const [, options] = fetchImpl.mock.calls[0]
    expect(options.headers.Authorization).toBe('Bearer fake-key')
    expect(options.body).not.toContain('fake-key')
    expect(buildRequest(input).text.format.schema.properties.tasks.maxItems).toBe(3)
  })

  it('fails clearly when OpenAI returns an error', async () => {
    const fetchImpl = vi.fn().mockResolvedValue({ ok: false, status: 401 })
    await expect(requestTasks(input, 'fake-key', fetchImpl)).rejects.toThrow('status 401')
  })

  it.each([
    ['the wrong number of tasks', [task]],
    ['an unknown size', [task, task, { ...task, size: 'huge' }]],
    ['too few steps', [task, task, { ...task, steps: ['One.'] }]],
    ['a blank title', [task, task, { ...task, title: ' ' }]],
  ])('rejects %s', (_name, tasks) => {
    expect(() => readTasks(reply(tasks), 3)).toThrow()
  })

  it('rejects a refusal or an empty reply', () => {
    expect(() => readTasks({ output: [] }, 3)).toThrow()
  })
})
