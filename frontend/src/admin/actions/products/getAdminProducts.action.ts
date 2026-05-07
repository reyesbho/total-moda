import type { Page, ProductSummary } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

interface GetAdminProductsParams {
  page?: number
  size?: number
  search?: string
}

export async function getAdminProductsAction(
  params: GetAdminProductsParams = {}
): Promise<Page<ProductSummary>> {
  const { data } = await totalModaApi.get<Page<ProductSummary>>('/api/v1/products', { params })
  return data
}
