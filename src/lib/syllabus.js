import { MAX_SYLLABUS, MIN_SYLLABUS } from '../../functions/shared/syllabusRules.js'
import { daysUntil, fromDateText, toDateText } from './dates.js'

const MAX_PDF_BYTES = 25 * 1024 * 1024
const MAX_PAGES = 80
const OFFLINE = 'Couldn’t reach the AI. Check your connection and try again.'

// Contact details aren't needed to find dates, so they never leave the browser.
export function removeContacts(text) {
  return text
    .replace(/[\w.+-]+@[\w-]+(\.[\w-]+)+/g, '[email]')
    .replace(/(?<!\d)(\+?1[\s.-]?)?(\(\d{3}\)\s?|\d{3}[\s.-])\d{3}[\s.-]\d{4}(?!\d)/g, '[phone]')
}

export async function readPdfText(file) {
  if (file.size > MAX_PDF_BYTES) throw new Error('That PDF is over 25 MB. Paste the text instead.')
  const { openPdf } = await import('./pdf.js')
  let pages
  try {
    pages = await openPdf(new Uint8Array(await file.arrayBuffer()), MAX_PAGES)
  } catch (error) {
    throw new Error('This PDF couldn’t be opened. It may be damaged or locked. Paste the text instead.', {
      cause: error,
    })
  }
  const text = pages.join('\n').trim()
  if (text.replace(/\s/g, '').length < MIN_SYLLABUS) {
    throw new Error('This PDF looks like a scan, so there’s no text to read. Paste the text instead.')
  }
  return text
}

export async function readSyllabus({ className, text, today }, signal) {
  const cleaned = removeContacts(text).replace(/[ \t]+/g, ' ').replace(/\n{3,}/g, '\n\n').trim()
  if (cleaned.length < MIN_SYLLABUS) throw new Error('Paste more of the syllabus, including its dates.')
  if (cleaned.length > MAX_SYLLABUS) {
    throw new Error('That syllabus is too long. Paste only the part with the schedule and due dates.')
  }
  let response
  let body
  try {
    response = await fetch('/api/syllabus', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ className, today, text: cleaned }),
      signal,
    })
    body = await response.json()
  } catch (error) {
    if (signal?.aborted) throw error
    throw new Error(OFFLINE, { cause: error })
  }
  if (!response.ok) throw new Error(body.error ?? OFFLINE)
  return body.items
}

// Made-up dates for demo mode, always in the near future.
export function sampleItems(now = new Date()) {
  const on = (days) => toDateText(new Date(now.getFullYear(), now.getMonth(), now.getDate() + days))
  return [
    { type: 'exam', title: 'Midterm 1', date: on(21) },
    { type: 'assignment', title: 'Problem set 1', date: on(4) },
    { type: 'assignment', title: 'Lab report', date: null },
    { type: 'topic', title: 'Introduction and review', date: on(0) },
    { type: 'topic', title: 'First main topic', date: on(7) },
  ]
}

const itemsOf = (course, type) => (course.syllabus ?? []).filter((item) => item.type === type)
const byDate = (a, b) => a.date.localeCompare(b.date)

// The next exam from the syllabus or the class form. If all have passed, gives the latest one.
export function nextExam(course, now = new Date()) {
  const exams = [
    ...itemsOf(course, 'exam'),
    ...(course.examDate ? [{ title: 'Exam', date: course.examDate }] : []),
  ].sort(byDate)
  return exams.find(({ date }) => daysUntil(date, now) >= 0) ?? exams.at(-1) ?? null
}

// Assignments due in the next 7 days, as the number of days from now.
export const dueThisWeek = (course, now) =>
  itemsOf(course, 'assignment')
    .map(({ date }) => daysUntil(date, now))
    .filter((days) => days >= 0 && days <= 7)
    .sort((a, b) => a - b)

function dayName(days, date) {
  if (days === 0) return 'today'
  if (days === 1) return 'tomorrow'
  const options = days < 7 ? { weekday: 'long' } : { month: 'long', day: 'numeric' }
  return fromDateText(date).toLocaleDateString(undefined, options)
}

// Goals to suggest for a session on the given day, without using AI.
export function sessionIdeas(course, day) {
  const ideas = itemsOf(course, 'assignment')
    .sort(byDate)
    .map(({ title, date }) => ({ title, date, days: daysUntil(date, day) }))
    .filter(({ days }) => days >= 0 && days <= 14)
    .slice(0, 2)
    .map(({ title, date, days }) => `Work on ${title}, due ${dayName(days, date)}`)

  const topic = itemsOf(course, 'topic')
    .sort(byDate)
    .filter(({ date }) => daysUntil(date, day) <= 0 && daysUntil(date, day) > -7)
    .at(-1)
  if (topic) ideas.push(`Review this week’s topic: ${topic.title}`)

  const exam = nextExam(course, day)
  const days = exam && daysUntil(exam.date, day)
  if (exam && days >= 0 && days <= 21) {
    ideas.push(`Get ready for ${exam.title}, ${days > 1 ? `in ${days} days` : dayName(days, exam.date)}`)
  }
  return ideas
}
