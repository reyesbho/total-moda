import type { Subcategory } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

interface SubcategoryPayload {
  categoryId: number
  name: string
  description?: string
  active: boolean
}

export async function createSubcategoryAction(payload: SubcategoryPayload): Promise<Subcategory> {
  const { data } = await totalModaApi.post<Subcategory>('/api/v1/subcategories', payload)
  return data
}

export async function updateSubcategoryAction(id: number, payload: SubcategoryPayload): Promise<Subcategory> {
  const { data } = await totalModaApi.put<Subcategory>(`/api/v1/subcategories/${id}`, payload)
  return data
}

export async function deleteSubcategoryAction(id: number): Promise<void> {
  await totalModaApi.delete(`/api/v1/subcategories/${id}`)
}
