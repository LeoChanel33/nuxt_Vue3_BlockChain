import { defineNuxtPlugin } from '#app'
import { createFeedbackService } from '../services/feedback'

export default defineNuxtPlugin(() => ({ provide: { feedback: createFeedbackService() } }))
