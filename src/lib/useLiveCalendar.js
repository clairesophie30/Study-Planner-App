import { useEffect, useEffectEvent, useState } from 'react'
import { readCalendarLink } from './readCalendar.js'

const EVERY = 15 * 60_000
const AFTER_RETURN = 2 * 60_000

// Checks a linked calendar on load, when the student comes back to the tab, and every 15 minutes.
export function useLiveCalendar(link, classes, onCalendar) {
  const [round, setRound] = useState(0)
  const [result, setResult] = useState({ key: null, error: '' })
  // Checking again after a class is added or renamed lets its events be labeled.
  const key = link ? JSON.stringify([round, link, classes.map(({ id, name }) => [id, name])]) : null

  const finish = useEffectEvent((calendar) => {
    onCalendar({ ...calendar, checkedAt: Date.now() })
    setResult({ key, error: '' })
  })

  useEffect(() => {
    if (!key) return undefined
    const controller = new AbortController()
    const { signal } = controller
    const [, url, pairs] = JSON.parse(key)
    readCalendarLink(url, { classes: pairs.map(([id, name]) => ({ id, name })), signal })
      .then((calendar) => !signal.aborted && finish(calendar))
      .catch((error) => !signal.aborted && setResult({ key, error: error.message }))
    return () => controller.abort()
  }, [key])

  useEffect(() => {
    if (!link) return undefined
    let last = Date.now()
    const again = () => {
      last = Date.now()
      setRound((current) => current + 1)
    }
    const timer = setInterval(() => document.visibilityState === 'visible' && again(), EVERY)
    const onReturn = () => {
      if (document.visibilityState === 'visible' && Date.now() - last > AFTER_RETURN) again()
    }
    document.addEventListener('visibilitychange', onReturn)
    return () => {
      clearInterval(timer)
      document.removeEventListener('visibilitychange', onReturn)
    }
  }, [link])

  return {
    checking: key !== null && result.key !== key,
    error: result.key === key ? result.error : '',
    check: () => setRound((current) => current + 1),
  }
}
