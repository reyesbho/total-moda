import type { Category } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

interface CategoryPayload {
  name: string
  description?: string
  active: boolean
}

export async function createCategoryAction(payload: CategoryPayload): Promise<Category> {
  const { data } = await totalModaApi.post<Category>('/api/v1/categories', payload)
  return data
}

export async function updateCategoryAction(id: number, payload: CategoryPayload): Promise<Category> {
  const { data } = await totalModaApi.put<Category>(`/api/v1/categories/${id}`, payload)
  return data
}

export async function deleteCategoryAction(id: number): Promise<void> {
  await totalModaApi.delete(`/api/v1/categories/${id}`)
}
