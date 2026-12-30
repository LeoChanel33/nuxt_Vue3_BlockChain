import { $fetch } from 'ofetch'
import { defineEventHandler, getCookie, getRequestHeader, setResponseHeader, setResponseStatus, type H3Event } from 'h3'
import type { AdminEnvelope, AdminIdentity } from '../../shared/types/admin'

export const ADMIN_COOKIE = 'nexus_admin_session'
export const ADMIN_COOKIE_PATH = '/api/admin'
export class AdminProxyError extends Error {
  constructor(readonly status: number, readonly response: AdminEnvelope<null>) { super(response.message) }
}
export function adminRoute<T>(handler: (event: H3Event) => Promise<T>) {
  return defineEventHandler(async event => {
    setResponseHeader(event, 'Cache-Control', 'no-store')
    try { return await handler(event) }
    catch (error) {
      if (!(error instanceof AdminProxyError)) throw error
      setResponseStatus(event, error.status)
      return error.response
    }
  })
}
export function requireAdminCookie(event: H3Event) {
  const token = getCookie(event, ADMIN_COOKIE)
  if (!token || !/^[0-9a-f]{64}$/.test(token)) throw new AdminProxyError(401, { code: 11001, message: '請先驗證管理員帳號', data: null })
  return `Bearer ${token}`
}
export function verifyAdminOrigin(event: H3Event) {
  const origin = getRequestHeader(event, 'origin')
  const host = getRequestHeader(event, 'host')
  if (!origin) return
  let sameOrigin = false
  try { sameOrigin = new URL(origin).host === host } catch { /* 無效的來源同樣拒絕。 */ }
  if (!sameOrigin) throw new AdminProxyError(403, { code: 11002, message: '不允許此來源的請求', data: null })
}
export function validAdmin(value: unknown): value is AdminIdentity {
  const admin = value as AdminIdentity | null
  return !!admin && Number.isSafeInteger(admin.id) && admin.id > 0 && typeof admin.account === 'string'
    && !!admin.account && admin.level === 0 && typeof admin.hashKey === 'string' && /^[0-9a-f]{64}$/.test(admin.hashKey)
}
export async function callAdminBackend<T>(baseURL: string, path: string, options: { method: 'GET' | 'POST'; body?: Record<string, unknown>; headers?: Record<string, string>; query?: Record<string, string> }): Promise<AdminEnvelope<T>> {
  let response
  try { response = await $fetch.raw<AdminEnvelope<T>>(path, { baseURL, ...options, retry: 0, timeout: 10000, ignoreResponseError: true }) }
  catch { throw new AdminProxyError(503, { code: 18005, message: '管理員服務暫時無法使用', data: null }) }
  const body = response._data
  if (response.status >= 400) {
    if ([400, 401, 403, 409, 429].includes(response.status) && body && Number.isInteger(body.code) && typeof body.message === 'string')
      throw new AdminProxyError(response.status, { code: body.code, message: body.message, data: null })
    throw new AdminProxyError(503, { code: 18005, message: '管理員服務暫時無法使用', data: null })
  }
  if (!body || !Number.isInteger(body.code) || typeof body.message !== 'string' || !Object.prototype.hasOwnProperty.call(body, 'data'))
    throw new AdminProxyError(502, { code: 18003, message: '管理員服務回應格式不正確', data: null })
  return body
}
