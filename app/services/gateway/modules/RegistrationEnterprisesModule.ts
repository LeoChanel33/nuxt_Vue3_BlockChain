import type { EnterpriseOption } from '../../../../shared/types/registration'
import type { ApiModule, ApiTransport } from '../ApiGateway'

export class RegistrationEnterprisesModule implements ApiModule<Record<string, never>, EnterpriseOption[]> {
  readonly method = 'GET' as const

  execute(_params: Record<string, never>, transport: ApiTransport) {
    return transport<EnterpriseOption[]>({ path: '/registration/enterprises', method: this.method })
  }
}
