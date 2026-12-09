import { totalModaApi } from '@/api/totalModa.api'
import type { CustomerBalance } from '@/interfaces'

export async function getCustomerBalanceAction(id: string): Promise<CustomerBalance> {
  const { data } = await totalModaApi.get<CustomerBalance>(`/api/v1/customers/${id}/balance`)
  return data
}
