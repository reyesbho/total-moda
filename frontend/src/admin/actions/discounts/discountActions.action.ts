import type { Discount, DiscountType } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export interface DiscountPayload {
  name: string
  discountType: DiscountType
  value: number
  productId?: string | null
  subcategoryId?: number | null
  categoryId?: number | null
  startsAt?: string | null
  endsAt?: string | null
  active: boolean
}

export async function createDiscountAction(payload: DiscountPayload): Promise<Discount> {
  const { data } = await totalModaApi.post<Discount>('/api/v1/discounts', payload)
  return data
}

export async function updateDiscountAction(id: number, payload: DiscountPayload): Promise<Discount> {
  const { data } = await totalModaApi.put<Discount>(`/api/v1/discounts/${id}`, payload)
  return data
}

export async function deleteDiscountAction(id: number): Promise<void> {
  await totalModaApi.delete(`/api/v1/discounts/${id}`)
}
