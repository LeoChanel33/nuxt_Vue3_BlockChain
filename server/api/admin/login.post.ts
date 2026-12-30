import { readBody, setCookie, getRequestURL } from 'h3'
import { useRuntimeConfig } from '#imports'
import type { AdminIdentity } from '../../../shared/types/admin'
import { adminRoute, callAdminBackend, validAdmin, verifyAdminOrigin, AdminProxyError, ADMIN_COOKIE, ADMIN_COOKIE_PATH } from '../../utils/adminProxy'

export default adminRoute(async event => {
  verifyAdminOrigin(event)
  const body = await readBody<unknown>(event)
  const input = body as { account?: unknown; password?: unknown } | null
  if (!input || typeof input.account !== 'string' || !input.account.trim() || input.account.length > 255
    || typeof input.password !== 'string' || !input.password || input.password.length > 1024)
    throw new AdminProxyError(400, { code: 10001, message: '請輸入管理員帳號與密碼', data: null })
  const result = await callAdminBackend<{ admin: AdminIdentity; accessToken: string; expiresIn: number }>(
    useRuntimeConfig(event).clientApiBase, '/eth/admin/api/auth/login', { method: 'POST', body: { account: input.account.trim(), password: input.password } })
  const session = result.data
  if (result.code !== 14100 || !validAdmin(session?.admin) || typeof session?.accessToken !== 'string'
    || !/^[0-9a-f]{64}$/.test(session.accessToken) || !Number.isFinite(session.expiresIn) || session.expiresIn <= 0)
    throw new AdminProxyError(502, { code: 18003, message: '管理員驗證回應不正確', data: null })
  setCookie(event, ADMIN_COOKIE, session.accessToken, { httpOnly: true, sameSite: 'strict', secure: getRequestURL(event).protocol === 'https:', path: ADMIN_COOKIE_PATH, maxAge: Math.min(session.expiresIn, 900) })
  return { code: result.code, message: result.message, data: session.admin }
})
