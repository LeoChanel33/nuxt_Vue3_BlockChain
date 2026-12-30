import { createError } from 'h3'
import type { AccountRegistrationPayload } from '../../shared/types/registration'

export function validateRegistration(body: unknown): AccountRegistrationPayload {
  if (!body || typeof body !== 'object' || Array.isArray(body)) {
    throw createError({ statusCode: 400, message: '請提供註冊資料。' })
  }
  const input = body as Record<string, unknown>
  const allowed = new Set(['account', 'password', 'mail', 'phone', 'address', 'main_company'])
  if (Object.keys(input).some(key => !allowed.has(key))) {
    throw createError({ statusCode: 400, message: '註冊資料含有不允許的欄位。' })
  }
  function text(field: string, label: string, max = 255) {
    const value = input[field]
    if (typeof value !== 'string' || !value.trim() || value.trim().length > max) {
      throw createError({ statusCode: 400, message: `${label}為必填，且不可超過 ${max} 字。` })
    }
    return value.trim()
  }
  const account = text('account', '帳號')
  const mail = text('mail', '電子郵件')
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(mail)) {
    throw createError({ statusCode: 400, message: '請輸入有效的電子郵件。' })
  }
  const password = input.password
  if (typeof password !== 'string' || !password.trim() || password.length < 8 || password.length > 128) {
    throw createError({ statusCode: 400, message: '密碼長度須為 8 至 128 字。' })
  }
  return {
    account, password, mail, phone: text('phone', '聯絡電話'),
    address: text('address', '通訊地址'), main_company: text('main_company', '所屬企業'),
  }
}
