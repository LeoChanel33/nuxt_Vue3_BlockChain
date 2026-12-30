import { useRuntimeConfig } from '#imports'
import type { AdminIdentity } from '../../../shared/types/admin'
import { adminRoute, callAdminBackend, requireAdminCookie, validAdmin, AdminProxyError } from '../../utils/adminProxy'
export default adminRoute(async event => {
  const result = await callAdminBackend<AdminIdentity>(useRuntimeConfig(event).clientApiBase, '/eth/admin/api/auth/session', { method: 'GET', headers: { Authorization: requireAdminCookie(event) } })
  if (result.code !== 14100 || !validAdmin(result.data)) throw new AdminProxyError(403, { code: 11002, message: '管理員資料不符合存取條件', data: null })
  return result
})
