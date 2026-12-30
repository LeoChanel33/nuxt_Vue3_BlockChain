export interface AdminIdentity { id: number; account: string; level: number; hashKey: string }
export interface AdminLoginPayload { account: string; password: string }
export interface AdminEnvelope<T> { code: number; message: string; data: T | null }
export interface PendingClient {
  id: number; account: string; level: number | null; createDate: string | null; certification: false
  mail: string | null; phone: string | null; address: string | null; mainCompany: string | null; walletAccount: string | null
}
export interface PendingClientsQuery { admin: AdminIdentity; date?: string }
