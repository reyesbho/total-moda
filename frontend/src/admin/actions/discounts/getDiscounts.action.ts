import type { Discount } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getDiscountsAction(): Promise<Discount[]> {
  const { data } = await totalModaApi.get<Discount[]>('/api/v1/discounts')
  return data
}
