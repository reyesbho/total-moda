import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { getProductsAction, type GetProductsParams } from '@/shop/actions/getProducts.action'

export function useProducts(params: GetProductsParams = {}) {
  return useQuery({
    queryKey: [
      'products',
      {
        page: params.page ?? 0,
        size: params.size ?? 20,
        categoryId: params.categoryId,
        subcategoryId: params.subcategoryId,
        brandId: params.brandId,
        search: params.search,
        sizes: params.sizes,
        colors: params.colors,
        minPrice: params.minPrice,
        maxPrice: params.maxPrice,
        sort: params.sort,
      },
    ],
    queryFn: () => getProductsAction(params),
    // Mantiene los resultados anteriores mientras carga un nuevo filtro (evita parpadeo)
    placeholderData: keepPreviousData,
  })
}
