import type { AccountRegistrationPayload, AccountRegistrationResponse } from '../../../../shared/types/registration'
import type { ApiModule, ApiTransport } from '../ApiGateway'

export class RegistrationModule implements ApiModule<AccountRegistrationPayload, AccountRegistrationResponse> {
  readonly method = 'POST' as const

  execute(params: AccountRegistrationPayload, transport: ApiTransport) {
    return transport<AccountRegistrationResponse>({
      path: '/registration/accounts', method: this.method,
      body: {
        account: params.account, password: params.password, mail: params.mail,
        phone: params.phone, address: params.address, main_company: params.main_company,
      },
    })
  }
}
