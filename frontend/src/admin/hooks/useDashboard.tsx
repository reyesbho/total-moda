import { useQuery } from '@tanstack/react-query'
import { getDashboardStatsAction } from '@/admin/actions/getDashboardStats.action'

export function useDashboard() {
  return useQuery({
    queryKey: ['dashboard', 'stats'],
    queryFn: getDashboardStatsAction,
    staleTime: 60_000,
  })
}
