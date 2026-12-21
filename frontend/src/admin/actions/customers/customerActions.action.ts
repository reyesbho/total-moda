import { totalModaApi } from '@/api/totalModa.api'
import type { Customer, CustomerPayload } from '@/interfaces'

export async function createCustomerAction(payload: CustomerPayload): Promise<Customer> {
  const { data } = await totalModaApi.post<Customer>('/api/v1/customers', payload)
  return data
}

export async function updateCustomerAction(id: string, payload: CustomerPayload): Promise<Customer> {
  const { data } = await totalModaApi.put<Customer>(`/api/v1/customers/${id}`, payload)
  return data
}

export async function deactivateCustomerAction(id: string): Promise<void> {
  await totalModaApi.delete(`/api/v1/customers/${id}`)
}
