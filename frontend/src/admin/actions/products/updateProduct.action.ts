import type { ProductDetail } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'
import type { CreateProductBody } from './createProduct.action'

export async function updateProductAction(
  id: string,
  body: CreateProductBody
): Promise<ProductDetail> {
  const { data } = await totalModaApi.put<ProductDetail>(`/api/v1/products/${id}`, body)
  return data
}
