import type { AdminEnvelope, AdminIdentity, AdminLoginPayload, PendingClient, PendingClientsQuery } from '../../../../shared/types/admin'
import type { ApiModule, ApiTransport } from '../ApiGateway'

export class AdminLoginModule implements ApiModule<AdminLoginPayload, AdminEnvelope<AdminIdentity>> {
  readonly method = 'POST' as const
  execute(params: AdminLoginPayload, transport: ApiTransport) {
    return transport<AdminEnvelope<AdminIdentity>>({ path: '/admin/login', method: this.method, body: { account: params.account, password: params.password } })
  }
}
export class AdminSessionModule implements ApiModule<Record<string, never>, AdminEnvelope<AdminIdentity>> {
  readonly method = 'GET' as const
  execute(_params: Record<string, never>, transport: ApiTransport) {
    return transport<AdminEnvelope<AdminIdentity>>({ path: '/admin/session', method: this.method })
  }
}
export class PendingClientsModule implements ApiModule<PendingClientsQuery, AdminEnvelope<PendingClient[]>> {
  readonly method = 'GET' as const
  execute(params: PendingClientsQuery, transport: ApiTransport) {
    return transport<AdminEnvelope<PendingClient[]>>({
      path: '/admin/clients/pending', method: this.method,
      query: params.date ? { date: params.date } : undefined,
      headers: { 'X-Admin-Account': params.admin.account, 'X-Admin-Level': String(params.admin.level), 'X-Admin-Hash-Key': params.admin.hashKey },
    })
  }
}
