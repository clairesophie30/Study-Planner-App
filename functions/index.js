import { initializeApp } from 'firebase-admin/app'
import { getFirestore } from 'firebase-admin/firestore'
import { logger } from 'firebase-functions'
import { defineSecret } from 'firebase-functions/params'
import { onRequest } from 'firebase-functions/v2/https'
import { createHandler } from './lib/handler.js'
import { reserveRequest } from './lib/limits.js'
import { requestTasks } from './lib/openai.js'

initializeApp()

// The value lives in Google Secret Manager. Only this function can read it.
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
