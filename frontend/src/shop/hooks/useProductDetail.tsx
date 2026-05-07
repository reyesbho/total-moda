import { useQuery } from '@tanstack/react-query'
import { getProductDetailAction } from '@/shop/actions/getProductDetail.action'

export function useProductDetail(id: string | undefined) {
  return useQuery({
    queryKey: ['product', id],
    queryFn: () => getProductDetailAction(id!),
    enabled: !!id,
  })
}
