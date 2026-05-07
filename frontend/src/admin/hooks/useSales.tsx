import { useQuery } from '@tanstack/react-query'
import { getSalesAction, getMySalesAction } from '@/admin/actions/sales/getSales.action'
import type { SaleStatus } from '@/interfaces'

interface UseSalesParams {
  role: 'ADMIN' | 'CAJERO'
  status?: SaleStatus
  page?: number
  size?: number
}

export function useSales({ role, status, page = 0, size = 20 }: UseSalesParams) {
  return useQuery({
    queryKey: ['sales', role, { status, page, size }],
    queryFn: () =>
      role === 'ADMIN'
        ? getSalesAction({ status, page, size })
        : getMySalesAction({ page, size }),
  })
}
