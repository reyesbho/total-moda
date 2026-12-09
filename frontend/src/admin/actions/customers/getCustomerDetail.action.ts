import { totalModaApi } from '@/api/totalModa.api'
import type { Customer } from '@/interfaces'

export async function getCustomerAction(id: string): Promise<Customer> {
  const { data } = await totalModaApi.get<Customer>(`/api/v1/customers/${id}`)
  return data
}
