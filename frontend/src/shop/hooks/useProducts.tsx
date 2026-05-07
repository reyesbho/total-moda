import { useQuery } from '@tanstack/react-query'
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
      },
    ],
    queryFn: () => getProductsAction(params),
  })
}
