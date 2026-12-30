import type {
  BlockchainBlock, BlockchainUser, BlockQuery, TransferPayload, TransferResult, UserQuery,
} from '../../../shared/types/blockchain'
import { ApiGateway, type ApiTransport } from './ApiGateway'
import { TransferModule } from './modules/TransferModule'
import { UserModule } from './modules/UserModule'
import { BlockModule } from './modules/BlockModule'
import { RegistrationModule } from './modules/RegistrationModule'
import { RegistrationEnterprisesModule } from './modules/RegistrationEnterprisesModule'
import { AdminLoginModule, AdminSessionModule, PendingClientsModule } from './modules/AdminModules'
import type { AdminEnvelope, AdminIdentity, AdminLoginPayload, PendingClient, PendingClientsQuery } from '../../../shared/types/admin'
import type { AccountRegistrationPayload, AccountRegistrationResponse, EnterpriseOption } from '../../../shared/types/registration'

export interface BlockchainSchema {
  adminLogin: { params: AdminLoginPayload; result: AdminEnvelope<AdminIdentity> }
  adminSession: { params: Record<string, never>; result: AdminEnvelope<AdminIdentity> }
  pendingClients: { params: PendingClientsQuery; result: AdminEnvelope<PendingClient[]> }
  registration: { params: AccountRegistrationPayload; result: AccountRegistrationResponse }
  registrationEnterprises: { params: Record<string, never>; result: EnterpriseOption[] }
  transfer: { params: TransferPayload; result: TransferResult }
  user: { params: UserQuery; result: BlockchainUser }
  block: { params: BlockQuery; result: BlockchainBlock }
}

export function createBlockchainGateway(transport: ApiTransport) {
  // 每次建立中介站時只建立、註冊一次模組，call 時重用模組物件。
  return new ApiGateway<BlockchainSchema>(transport)
    .register('transfer', new TransferModule())
    .register('user', new UserModule())
    .register('block', new BlockModule())
    .register('registration', new RegistrationModule())
    .register('registrationEnterprises', new RegistrationEnterprisesModule())
    .register('adminLogin', new AdminLoginModule())
    .register('adminSession', new AdminSessionModule())
    .register('pendingClients', new PendingClientsModule())
}
