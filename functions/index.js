import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { defineSecret } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'
import { CALENDAR_LIMITS, createCalendarHandler, fetchCalendar } from './lib/calendarFeed.js'
import { createHandler } from './lib/handler.js'
import { reserveRequest } from './lib/limits.js'
import { requestTasks } from './lib/openai.js'
import { SYLLABUS_LIMITS, createSyllabusHandler, requestItems } from './lib/syllabus.js'

initializeApp()

// The value lives in Google Secret Manager. Only these functions can read it.
const openAiKey = defineSecret('OPEN_API_KEY')

const handler = createHandler({
  reserve: (ip) => reserveRequest(getFirestore(), { ip, secret: openAiKey.value() }),
  createTasks: (input) => requestTasks(input, openAiKey.value()),
  logError: (error) => logger.error('Plan request failed', { reason: error.message }),
})

export const generatePlan = onRequest(
  {
    region: 'us-central1',
    secrets: [openAiKey],
    maxInstances: 3,
    timeoutSeconds: 60,
    invoker: 'public',
  },
  handler,
)

// Reads a student's Google Calendar link. Browsers can't read these links directly.
// The secret is used only to scramble visitor IDs for the daily limit.
export const readCalendar = onRequest(
  {
    region: 'us-central1',
    secrets: [openAiKey],
    maxInstances: 3,
    timeoutSeconds: 30,
    invoker: 'public',
  },
  createCalendarHandler({
    reserve: (ip) =>
      reserveRequest(getFirestore(), { ip, secret: openAiKey.value(), limits: CALENDAR_LIMITS }),
    readCalendar: fetchCalendar,
    logError: (error) => logger.error('Calendar request failed', { reason: error.name }),
  }),
)

export const readSyllabus = onRequest(
  {
    region: 'us-central1',
    secrets: [openAiKey],
    maxInstances: 3,
    timeoutSeconds: 60,
    invoker: 'public',
  },
  createSyllabusHandler({
    reserve: (ip) =>
      reserveRequest(getFirestore(), { ip, secret: openAiKey.value(), limits: SYLLABUS_LIMITS }),
    readSyllabus: (input) => requestItems(input, openAiKey.value()),
    logError: (error) => logger.error('Syllabus request failed', { reason: error.message }),
  }),
)
