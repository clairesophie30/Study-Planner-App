import { checkRequest } from '../shared/rules.js'
import { VISITOR_DAILY_LIMIT } from './limits.js'

const LIMIT_MESSAGES = {
  visitor: `You’ve used all ${VISITOR_DAILY_LIMIT} AI plans for today. Try again tomorrow, or use a sample plan.`,
  total: 'The app has used all its AI plans for today. Try again tomorrow, or use a sample plan.',
}

// reserve, createTasks, and logError are passed in so tests can run without Firebase or OpenAI.
export function createHandler({ reserve, createTasks, logError }) {
  return async function handler(req, res) {
    res.set('Cache-Control', 'no-store')

    if (req.method !== 'POST') {
      res.set('Allow', 'POST')
      return res.status(405).json({ error: 'Use POST to create a plan.' })
    }
    if (!req.is('application/json')) {
      return res.status(415).json({ error: 'Send the plan details as JSON.' })
    }

    const { value, errors, ok } = checkRequest(req.body ?? {})
    if (!ok) return res.status(400).json({ error: Object.values(errors)[0] })

    try {
      const ip = req.get('x-forwarded-for')?.split(',')[0].trim() || req.ip || 'unknown'
      const blocked = await reserve(ip)
      if (blocked) return res.status(429).json({ error: LIMIT_MESSAGES[blocked] })
      return res.status(200).json({ tasks: await createTasks(value) })
    } catch (error) {
      logError(error)
      return res
        .status(502)
        .json({ error: 'The AI couldn’t make a plan this time. Try again, or use a sample plan.' })
    }
  }
}
