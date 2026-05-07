import { useQuery } from '@tanstack/react-query'
import { getAdminProductDetailAction } from '@/admin/actions/products/getAdminProductDetail.action'

export function useAdminProductDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['admin', 'products', id],
    queryFn: () => getAdminProductDetailAction(id!),
    enabled: !!id,
  })
}
