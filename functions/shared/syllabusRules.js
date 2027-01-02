// Rules used by both the React app and the Cloud Function. Nothing secret belongs here.
export const MAX_SYLLABUS = 60_000
export const MIN_SYLLABUS = 40
export const MAX_ITEMS = 80
export const ITEM_TYPES = ['exam', 'assignment', 'topic']

// True only for real calendar dates written as YYYY-MM-DD.
export function isDate(text) {
  if (typeof text !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(text)) return false
  const date = new Date(`${text}T00:00:00Z`)
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text)
}
