export interface EnterpriseOption {
  enterprises_name: string
  enterprises_number: string
}

export interface AccountRegistrationPayload {
  account: string
  password: string
  mail: string
  phone: string
  address: string
  main_company: string
}

export interface AccountRegistrationResult {
  id: number
  account: string
  certification: false
}

export interface AccountRegistrationResponse {
  code: number
  message: string
  data: AccountRegistrationResult | null
}
