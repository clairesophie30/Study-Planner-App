import { ITEM_TYPES, isDate } from '../../functions/shared/syllabusRules.js'
import { CONFIDENCES, DIFFICULTIES } from './classes.js'
import { isZone } from './timeZone.js'
import { isPlan } from './storage.js'
import { DEFAULT_SETTINGS, RUN_LENGTHS, SESSION_LENGTHS } from './weekPlan.js'

const KEY = 'study-planner:schedule'
export const EMPTY_SCHEDULE = { version: 1, classes: [], settings: DEFAULT_SETTINGS, week: null, changed: false, notices: [], history: [] }

const isText = (value) => typeof value === 'string'
const isRange = ({ start, end }) => Number.isFinite(start) && Number.isFinite(end) && end > start

const isSyllabus = (items) =>
  Array.isArray(items) &&
  items.every((item) => ITEM_TYPES.includes(item?.type) && isText(item.title) && isDate(item.date))

const isClass = (course) =>
  isText(course?.id) &&
  isText(course.name) &&
  Number.isInteger(course.credits) &&
  (course.examDate === null || /^\d{4}-\d{2}-\d{2}$/.test(course.examDate)) &&
  DIFFICULTIES.includes(course.difficulty) &&
  CONFIDENCES.includes(course.confidence) &&
  (course.hours === null || Number.isFinite(course.hours)) &&
  (course.syllabus == null || isSyllabus(course.syllabus))

const isSettings = (settings) =>
  SESSION_LENGTHS.includes(settings?.sessionMinutes) &&
  RUN_LENGTHS.includes(settings.runMinutes) &&
  (settings.timeZone == null || isZone(settings.timeZone)) &&
  Number.isInteger(settings.runs) &&
  Array.isArray(settings.dayLimits) &&
  settings.dayLimits.length === 7 &&
  settings.dayLimits.every((limit) => limit === 'auto' || Number.isInteger(limit))

const isOptional = (value, type) => value == null || typeof value === type
const isSession = (session) =>
  isText(session?.id) &&
  isText(session.classId) &&
  isRange(session) &&
  (session.plan == null || isPlan(session.plan)) &&
  isOptional(session.goal, 'string') &&
  isOptional(session.summary, 'string') &&
  isOptional(session.own, 'boolean') &&
  isOptional(session.done, 'boolean')

const isWeek = (week) =>
  week === null ||
  (Number.isFinite(week?.start) &&
    Number.isFinite(week.hoursWanted) &&
    Array.isArray(week.sessions) &&
    week.sessions.every(isSession) &&
    Array.isArray(week.runs) &&
    week.runs.every((run) => Array.isArray(run) && isRange({ start: run[0], end: run[1] })))

const isNotices = (notices = []) =>
  Array.isArray(notices) &&
  notices.every(
    (notice) =>
      (notice?.classId === null || isText(notice?.classId)) &&
      Number.isFinite(notice.from) &&
      (notice.to === null || Number.isFinite(notice.to)),
  )

export function loadSchedule() {
  try {
    const saved = JSON.parse(localStorage.getItem(KEY))
    const valid =
      saved?.version === 1 &&
      Array.isArray(saved.classes) &&
      saved.classes.every(isClass) &&
      isSettings(saved.settings) &&
      isWeek(saved.week) &&
      isNotices(saved.notices) &&
      (saved.history == null || (Array.isArray(saved.history) && saved.history.every(isSession)))
    return valid ? saved : EMPTY_SCHEDULE
  } catch {
    return EMPTY_SCHEDULE
  }
}

export function saveSchedule(schedule) {
  try {
    localStorage.setItem(KEY, JSON.stringify(schedule))
    return true
  } catch {
    return false
  }
}
