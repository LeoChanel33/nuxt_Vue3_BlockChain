import type { EnterpriseOption } from '../types/registration'

export function enterpriseLabel(enterprise: EnterpriseOption): string {
  return `${enterprise.enterprises_name} / ${enterprise.enterprises_number}`
}
