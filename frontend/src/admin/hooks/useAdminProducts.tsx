import { useQuery } from '@tanstack/react-query'
import { getAdminProductsAction } from '@/admin/actions/products/getAdminProducts.action'

interface UseAdminProductsParams {
  page?: number
  size?: number
  search?: string
}

export function useAdminProducts(params: UseAdminProductsParams = {}) {
  const { page = 0, size = 20, search = '' } = params
  return useQuery({
    queryKey: ['admin', 'products', { page, size, search }],
    queryFn: () => getAdminProductsAction({ page, size, search }),
  })
}
