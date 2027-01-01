// @vitest-environment node
import { TOTAL_DAILY_LIMIT, VISITOR_DAILY_LIMIT, reserveRequest, visitorId } from '../lib/limits.js'

// A small stand-in for Firestore that keeps documents in memory.
function fakeDb() {
  const docs = new Map()
  const doc = (path) => ({
    path,
    collection: (name) => ({ doc: (id) => doc(`${path}/${name}/${id}`) }),
  })
  return {
    docs,
    collection: (name) => ({ doc: (id) => doc(`${name}/${id}`) }),
    runTransaction: (run) =>
      run({
        get: async (ref) => ({ data: () => docs.get(ref.path) }),
        set: (ref, data) => docs.set(ref.path, data),
      }),
  }
}

const now = new Date('2027-01-03T12:00:00Z')
const secret = 'test-secret'

describe('daily limits', () => {
  it('blocks a visitor after their limit but lets others continue', async () => {
    const db = fakeDb()
    for (let i = 0; i < VISITOR_DAILY_LIMIT; i += 1) {
      expect(await reserveRequest(db, { ip: 'a', secret, now })).toBeNull()
    }
    expect(await reserveRequest(db, { ip: 'a', secret, now })).toBe('visitor')
    expect(await reserveRequest(db, { ip: 'b', secret, now })).toBeNull()
  })

  it('blocks everyone after the total limit, then resets the next day', async () => {
    const db = fakeDb()
    for (let i = 0; i < TOTAL_DAILY_LIMIT; i += 1) {
      expect(await reserveRequest(db, { ip: `visitor-${i}`, secret, now })).toBeNull()
    }
    expect(await reserveRequest(db, { ip: 'new', secret, now })).toBe('total')
    const tomorrow = new Date('2027-01-04T00:00:00Z')
    expect(await reserveRequest(db, { ip: 'new', secret, now: tomorrow })).toBeNull()
  })

  it('never stores the IP address', async () => {
    const db = fakeDb()
    await reserveRequest(db, { ip: '203.0.113.7', secret, now })
    expect(JSON.stringify([...db.docs])).not.toContain('203.0.113.7')
    expect(visitorId('a', '2027-01-03', secret)).not.toBe(visitorId('a', '2027-01-04', secret))
  })
})
