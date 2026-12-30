import { defineEventHandler, readBody, setResponseHeader, setResponseStatus } from 'h3'
import { useRuntimeConfig } from '#imports'
import { ClientRegistrationError, registerAccount } from '../../services/registrationService'

export default defineEventHandler(async event => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  try {
    const result = await registerAccount(await readBody<unknown>(event), useRuntimeConfig(event).clientApiBase)
    setResponseStatus(event, 201)
    return result
  } catch (error) {
    if (!(error instanceof ClientRegistrationError)) throw error
    setResponseStatus(event, error.statusCode)
    return error.response
  }
})
