import { getQuery, getRequestHeader } from 'h3'
import { useRuntimeConfig } from '#imports'
import type { PendingClient } from '../../../../shared/types/admin'
import { adminRoute, callAdminBackend, requireAdminCookie, AdminProxyError } from '../../../utils/adminProxy'
export default adminRoute(async event => {
  const authorization = requireAdminCookie(event)
  const date = getQuery(event).date
  if (date !== undefined && (typeof date !== 'string' || !/^\d{4}-\d{2}-\d{2}$/.test(date)))
    throw new AdminProxyError(400, { code: 10001, message: '日期格式須為 yyyy-MM-dd', data: null })
  const result = await callAdminBackend<PendingClient[]>(useRuntimeConfig(event).clientApiBase, '/eth/admin/api/clients/pending', {
    method: 'GET', query: date ? { date } : undefined,
    headers: { Authorization: authorization, 'X-Admin-Account': getRequestHeader(event, 'x-admin-account') ?? '', 'X-Admin-Level': getRequestHeader(event, 'x-admin-level') ?? '', 'X-Admin-Hash-Key': getRequestHeader(event, 'x-admin-hash-key') ?? '' },
  })
  if (result.code !== 14010 || !Array.isArray(result.data)) throw new AdminProxyError(502, { code: 18003, message: '待審核清單回應不正確', data: null })
  return result
})
