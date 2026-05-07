import type { ProductDetail } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getAdminProductDetailAction(id: string): Promise<ProductDetail> {
  const { data } = await totalModaApi.get<ProductDetail>(`/api/v1/products/${id}`)
  return data
}
