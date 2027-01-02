import { createHmac } from 'node:crypto'

export const VISITOR_DAILY_LIMIT = 10
export const TOTAL_DAILY_LIMIT = 50

// Turns an IP address into an ID that can't be reversed without the secret, and changes daily.
export function visitorId(ip, day, secret) {
  return createHmac('sha256', secret).update(`${day}:${ip}`).digest('hex').slice(0, 32)
}

const PLAN_LIMITS = {
  name: 'usage',
  visitorLimit: VISITOR_DAILY_LIMIT,
  totalLimit: TOTAL_DAILY_LIMIT,
}

export function checkLimits({ visitor = 0, total = 0 }, { visitorLimit, totalLimit } = PLAN_LIMITS) {
  if (visitor >= visitorLimit) return 'visitor'
  if (total >= totalLimit) return 'total'
  return null
}

// Counts the request before the work is done, so parallel requests can't slip past a limit.
export async function reserveRequest(db, { ip, secret, now = new Date(), limits = PLAN_LIMITS }) {
  const day = now.toISOString().slice(0, 10)
  const dayRef = db.collection(limits.name).doc(day)
  const visitorRef = dayRef.collection('visitors').doc(visitorId(ip, day, secret))

  return db.runTransaction(async (transaction) => {
    const [dayDoc, visitorDoc] = await Promise.all([
      transaction.get(dayRef),
      transaction.get(visitorRef),
    ])
    const total = dayDoc.data()?.count ?? 0
    const visitor = visitorDoc.data()?.count ?? 0
    const blocked = checkLimits({ visitor, total }, limits)
    if (!blocked) {
      transaction.set(dayRef, { count: total + 1 })
      transaction.set(visitorRef, { count: visitor + 1 })
    }
    return blocked
  })
}
