import type { Category } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export async function getCategoriesAction(): Promise<Category[]> {
  const { data } = await totalModaApi.get<Category[]>('/api/v1/categories')
  return data
}
