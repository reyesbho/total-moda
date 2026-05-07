import { useQuery } from '@tanstack/react-query'
import type { User } from '@/interfaces'
import { getRecentSalesAction, getMyRecentSalesAction } from '@/admin/actions/getRecentSales.action'

export function useRecentSales(role: User['role']) {
  return useQuery({
    queryKey: ['sales', 'recent', role],
    queryFn: role === 'ADMIN' ? getRecentSalesAction : getMyRecentSalesAction,
  })
}
