import { totalModaApi } from '@/api/totalModa.api'
import type { Page, Sale, SaleStatus } from '@/interfaces'

interface GetSalesParams {
  status?: SaleStatus
  page?: number
  size?: number
}

export async function getSalesAction(params: GetSalesParams = {}): Promise<Page<Sale>> {
  const { status, page = 0, size = 20 } = params
  const { data } = await totalModaApi.get<Page<Sale>>('/api/v1/sales', {
    params: {
      ...(status ? { status } : {}),
      page,
      size,
    },
  })
  return data
}

export async function getMySalesAction(params: Pick<GetSalesParams, 'page' | 'size'> = {}): Promise<Page<Sale>> {
  const { page = 0, size = 20 } = params
  const { data } = await totalModaApi.get<Page<Sale>>('/api/v1/sales/my', {
    params: { page, size },
  })
  return data
}
