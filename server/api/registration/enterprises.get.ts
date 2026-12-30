import { defineEventHandler, setResponseHeader } from 'h3'
import { registrationEnterprises } from '~~/server/config/registrationEnterprises'

export default defineEventHandler(event => {
  setResponseHeader(event, 'Cache-Control', 'no-store')
  return registrationEnterprises
})
