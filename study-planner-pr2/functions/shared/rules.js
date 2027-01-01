// Rules used by both the React form and the Cloud Function. Nothing secret belongs here.
export const MIN_MINUTES = 15
export const MAX_MINUTES = 240
export const MAX_SUBJECT = 80
export const MAX_GOAL = 300
export const SIZES = ['small', 'medium', 'large']

export function checkRequest({ subject, minutes, goal } = {}) {
  const value = {
    subject: typeof subject === 'string' ? subject.trim() : '',
    minutes: minutes === '' || minutes === null ? NaN : Number(minutes),
    goal: typeof goal === 'string' ? goal.trim() : '',
  }
  const errors = {}

  if (!value.subject) errors.subject = 'Enter the subject you’re studying.'
  else if (value.subject.length > MAX_SUBJECT)
    errors.subject = `Keep the subject to ${MAX_SUBJECT} characters or fewer.`

  if (
    !Number.isInteger(value.minutes) ||
    value.minutes < MIN_MINUTES ||
    value.minutes > MAX_MINUTES
  )
    errors.minutes = `Enter a whole number from ${MIN_MINUTES} to ${MAX_MINUTES} minutes.`

  if (!value.goal) errors.goal = 'Enter what you want to get done.'
  else if (value.goal.length > MAX_GOAL)
    errors.goal = `Keep the goal to ${MAX_GOAL} characters or fewer.`

  return { value, errors, ok: Object.keys(errors).length === 0 }
}

export function taskCountFor(minutes) {
  if (minutes < 45) return 3
  if (minutes < 90) return 4
  if (minutes < 150) return 5
  return 6
}
