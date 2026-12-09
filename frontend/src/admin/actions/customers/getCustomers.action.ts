import { totalModaApi } from '@/api/totalModa.api'
import type { Customer, Page } from '@/interfaces'

interface GetCustomersParams {
  search?: string
  page?: number
  size?: number
}

export async function getCustomersAction(params: GetCustomersParams = {}): Promise<Page<Customer>> {
  const { search, page = 0, size = 20 } = params
  const { data } = await totalModaApi.get<Page<Customer>>('/api/v1/customers', {
    params: {
      ...(search ? { search } : {}),
      page,
      size,
    },
  })
  return data
}
