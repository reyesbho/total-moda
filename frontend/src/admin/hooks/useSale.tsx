import { useQuery } from '@tanstack/react-query'
import { getSaleAction } from '@/admin/actions/sales/getSale.action'

export function useSale(id: string | null) {
  return useQuery({
    queryKey: ['sale', id],
    queryFn: () => getSaleAction(id!),
    enabled: !!id,
  })
}
