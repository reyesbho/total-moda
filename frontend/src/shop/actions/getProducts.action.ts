import { totalModaApi } from '@/api/totalModa.api'
import type { Page, ProductSummary } from '@/interfaces'

export interface GetProductsParams {
  page?: number
  size?: number
  categoryId?: number
  subcategoryId?: number
  brandId?: number
  search?: string
  sizes?: string[]
  colors?: string[]
  minPrice?: number
  maxPrice?: number
  /** Formato Spring: "basePrice,asc". Sin valor → más recientes primero. */
  sort?: string
}

export async function getProductsAction(params: GetProductsParams = {}): Promise<Page<ProductSummary>> {
  const { data } = await totalModaApi.get<Page<ProductSummary>>('/api/v1/public/products', {
    params: {
      page: params.page ?? 0,
      size: params.size ?? 20,
      ...(params.categoryId != null && { categoryId: params.categoryId }),
      ...(params.subcategoryId != null && { subcategoryId: params.subcategoryId }),
      ...(params.brandId != null && { brandId: params.brandId }),
      ...(params.search ? { search: params.search } : {}),
      ...(params.sizes?.length ? { sizes: params.sizes.join(',') } : {}),
      ...(params.colors?.length ? { colors: params.colors.join(',') } : {}),
      ...(params.minPrice != null && { minPrice: params.minPrice }),
      ...(params.maxPrice != null && { maxPrice: params.maxPrice }),
      ...(params.sort ? { sort: params.sort } : {}),
    },
  })
  return data
}
