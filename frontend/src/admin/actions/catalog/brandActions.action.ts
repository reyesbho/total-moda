import type { Brand } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

interface BrandPayload {
  name: string
}

export async function createBrandAction(payload: BrandPayload): Promise<Brand> {
  const { data } = await totalModaApi.post<Brand>('/api/v1/brands', payload)
  return data
}

export async function updateBrandAction(id: number, payload: BrandPayload): Promise<Brand> {
  const { data } = await totalModaApi.put<Brand>(`/api/v1/brands/${id}`, payload)
  return data
}

export async function deleteBrandAction(id: number): Promise<void> {
  await totalModaApi.delete(`/api/v1/brands/${id}`)
}
