import { createError } from 'h3'
import { $fetch } from 'ofetch'
import type { AccountRegistrationResult } from '../../shared/types/registration'
import { enterpriseLabel } from '../../shared/utils/registration'
import { registrationEnterprises } from '../config/registrationEnterprises'
import { validateRegistration } from '../utils/registrationValidation'

interface RegistrationEnvelope<T> {
  code: number
  message: string
  data: T
}

export class ClientRegistrationError extends Error {
  constructor(readonly statusCode: number, readonly response: RegistrationEnvelope<null>) {
    super(response.message)
  }
}

export async function registerAccount(body: unknown, backendBase: string): Promise<RegistrationEnvelope<AccountRegistrationResult>> {
  const payload = validateRegistration(body)
  if (!registrationEnterprises.some(enterprise => enterpriseLabel(enterprise) === payload.main_company)) {
    throw createError({ statusCode: 400, message: '請從清單選擇有效的所屬企業。' })
  }
  let response
  try {
    response = await $fetch.raw<RegistrationEnvelope<AccountRegistrationResult>>('/eth/client/api/accounts/register', {
      baseURL: backendBase,
      method: 'POST',
      body: {
        account: payload.account, password: payload.password, mail: payload.mail,
        phone: payload.phone, address: payload.address, mainCompany: payload.main_company,
      },
      retry: 0,
      timeout: 10000,
      ignoreResponseError: true,
    })
  } catch {
    throw createError({ statusCode: 503, message: '註冊服務暫時無法使用，請稍後再試。' })
  }
  const envelope = response._data
  if (response.status >= 400) {
    if ([400, 409, 422, 429].includes(response.status) && envelope
      && Number.isInteger(envelope.code) && typeof envelope.message === 'string') {
      throw new ClientRegistrationError(response.status, { code: envelope.code, message: envelope.message, data: null })
    }
    throw createError({ statusCode: 503, message: '註冊服務暫時無法使用，請稍後再試。' })
  }
  const result = envelope?.data
  if (response.status !== 201 || envelope?.code !== 12000 || typeof envelope.message !== 'string'
    || !result || !Number.isSafeInteger(result.id) || result.id <= 0
    || result.account !== payload.account || result.certification !== false) {
    throw createError({ statusCode: 502, message: '註冊服務回應格式不正確，請聯絡管理員。' })
  }
  // 只回傳表單所需資料；密碼與 hash_key 不傳回瀏覽器。
  return { code: envelope.code, message: envelope.message, data: { id: result.id, account: result.account, certification: false } }
}
