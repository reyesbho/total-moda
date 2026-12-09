import { totalModaApi } from '@/api/totalModa.api'
import type { Brand, CatalogFilters, Category } from '@/interfaces'

export async function getCategoriesAction(): Promise<Category[]> {
  const { data } = await totalModaApi.get<Category[]>('/api/v1/public/categories')
  return data
}

export async function getBrandsAction(): Promise<Brand[]> {
  const { data } = await totalModaApi.get<Brand[]>('/api/v1/public/brands')
  return data
}

export async function getCatalogFiltersAction(): Promise<CatalogFilters> {
  const { data } = await totalModaApi.get<CatalogFilters>('/api/v1/public/products/filters')
  return data
}
