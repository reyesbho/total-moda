import type { Page, Sale } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getRecentSalesAction(): Promise<Page<Sale>> {
  const { data } = await totalModaApi.get<Page<Sale>>('/api/v1/sales', {
    params: { size: 5, sort: 'createdAt,desc' },
  })
  return data
}

export async function getMyRecentSalesAction(): Promise<Page<Sale>> {
  const { data } = await totalModaApi.get<Page<Sale>>('/api/v1/sales/my', {
    params: { size: 5 },
  })
  return data
}
