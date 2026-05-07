import type { ProductDetail } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export interface CreateProductBody {
  subcategoryId: number
  brandId?: number
  name: string
  description?: string
  basePrice: number
  active: boolean
}

export async function createProductAction(body: CreateProductBody): Promise<ProductDetail> {
  const { data } = await totalModaApi.post<ProductDetail>('/api/v1/products', body)
  return data
}
