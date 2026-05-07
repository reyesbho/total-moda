import type { Brand } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getBrandsAction(): Promise<Brand[]> {
  const { data } = await totalModaApi.get<Brand[]>('/api/v1/brands')
  return data
}
