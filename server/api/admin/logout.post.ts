import { deleteCookie, getCookie } from 'h3'
import { useRuntimeConfig } from '#imports'
import { adminRoute, callAdminBackend, verifyAdminOrigin, ADMIN_COOKIE, ADMIN_COOKIE_PATH } from '../../utils/adminProxy'
export default adminRoute(async event => {
  verifyAdminOrigin(event)
  const token = getCookie(event, ADMIN_COOKIE)
  deleteCookie(event, ADMIN_COOKIE, { path: ADMIN_COOKIE_PATH })
  if (token) await callAdminBackend(useRuntimeConfig(event).clientApiBase, '/eth/admin/api/auth/logout', { method: 'POST', headers: { Authorization: `Bearer ${token}` } })
  return { code: 0, message: '管理員已登出', data: null }
})
