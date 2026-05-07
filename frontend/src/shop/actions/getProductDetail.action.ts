import { totalModaApi } from '@/api/totalModa.api'
import type { ProductDetail } from '@/interfaces'

export async function getProductDetailAction(id: string): Promise<ProductDetail> {
  const { data } = await totalModaApi.get<ProductDetail>(`/api/v1/public/products/${id}`)
  return data
}
