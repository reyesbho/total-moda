import { totalModaApi } from '@/api/totalModa.api'
import type { VariantAvailability } from '@/interfaces'

export async function getVariantAvailabilityAction(variantIds: string[]): Promise<VariantAvailability[]> {
  const { data } = await totalModaApi.get<VariantAvailability[]>('/api/v1/public/availability', {
    params: { variantIds: variantIds.join(',') },
  })
  return data
}
