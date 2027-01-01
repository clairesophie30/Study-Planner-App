// A class, its suggested weekly hours, and the checks for the class form.
export const MAX_CLASSES = 8
export const DIFFICULTIES = ['easy', 'medium', 'hard']
export const CONFIDENCES = ['low', 'medium', 'high']
export const COLORS = ['#24523b', '#4a6fa5', '#8a4f9e', '#a83f55', '#1f7f86', '#6f6423', '#3f3f94', '#5a646e']

const HOURS_PER_CREDIT = 2
const DIFFICULTY_CHANGE = { easy: -0.25, medium: 0, hard: 0.25 }
const CONFIDENCE_CHANGE = { low: 0.25, medium: 0, high: -0.25 }
const EXAM_CHANGE = 0.25
const EXAM_SOON_DAYS = 14

// Days until the exam, or null if there's no exam date. Negative means it has passed.
export function daysToExam({ examDate }, now = new Date()) {
  if (!examDate) return null
  const [year, month, day] = examDate.split('-').map(Number)
  // Noon avoids being an hour off when the clocks change.
  const exam = new Date(year, month - 1, day, 12)
  const today = new Date(now.getFullYear(), now.getMonth(), now.getDate(), 12)
  return Math.round((exam - today) / 86_400_000)
}

export function suggestedHours(course, now = new Date()) {
  const days = daysToExam(course, now)
  const examSoon = days !== null && days >= 0 && days <= EXAM_SOON_DAYS
  const change =
    DIFFICULTY_CHANGE[course.difficulty] +
    CONFIDENCE_CHANGE[course.confidence] +
    (examSoon ? EXAM_CHANGE : 0)
  return Math.round(course.credits * HOURS_PER_CREDIT * (1 + change) * 2) / 2
}

export const weeklyHours = (course, now) => course.hours ?? suggestedHours(course, now)

export function checkClass(draft) {
  const value = {
    name: draft.name.trim(),
    credits: Number(draft.credits),
    examDate: draft.examDate || null,
    difficulty: draft.difficulty,
    confidence: draft.confidence,
    hours: String(draft.hours).trim() === '' ? null : Number(draft.hours),
  }
  const errors = {}
  if (!value.name) errors.name = 'Enter the class name.'
  if (!Number.isInteger(value.credits) || value.credits < 1 || value.credits > 12)
    errors.credits = 'Enter 1 to 12.'
  if (value.hours !== null && !(value.hours >= 0.5 && value.hours <= 40))
    errors.hours = 'Enter 0.5 to 40 hours, or leave this blank.'
  return { value, errors, ok: Object.keys(errors).length === 0 }
}
