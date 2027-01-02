// Helpers for calendar dates saved as YYYY-MM-DD.
const pad = (number) => String(number).padStart(2, '0')

export const toDateText = (date) =>
  `${date.getFullYear()}-${pad(date.getMonth() + 1)}-${pad(date.getDate())}`

// Noon avoids being an hour off when the clocks change.
export function fromDateText(text) {
  const [year, month, day] = text.split('-').map(Number)
  return new Date(year, month - 1, day, 12)
}

export function daysUntil(text, now = new Date()) {
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  return Math.round((fromDateText(text) - today) / 86_400_000)
}
