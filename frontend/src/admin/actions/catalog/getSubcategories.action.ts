import type { Subcategory } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getSubcategoriesAction(categoryId?: number): Promise<Subcategory[]> {
  const { data } = await totalModaApi.get<Subcategory[]>('/api/v1/subcategories', {
    params: categoryId !== undefined ? { categoryId } : undefined,
  })
  return data
}
