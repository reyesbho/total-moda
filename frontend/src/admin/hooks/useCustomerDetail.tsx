import { useQuery } from '@tanstack/react-query'
import { getCustomerAction } from '@/admin/actions/customers/getCustomerDetail.action'
import { getCustomerBalanceAction } from '@/admin/actions/customers/getCustomerBalance.action'
import { getCustomerMovementsAction } from '@/admin/actions/customers/getCustomerMovements.action'

export function useCustomerDetail(id: string | null) {
  return useQuery({
    queryKey: ['customer', id],
    queryFn: () => getCustomerAction(id!),
    enabled: !!id,
  })
}

export function useCustomerBalance(id: string | null) {
  return useQuery({
    queryKey: ['customer', id, 'balance'],
    queryFn: () => getCustomerBalanceAction(id!),
    enabled: !!id,
  })
}

interface UseCustomerMovementsParams {
  page?: number
  size?: number
}

export function useCustomerMovements(id: string | null, params: UseCustomerMovementsParams = {}) {
  return useQuery({
    queryKey: ['customer', id, 'movements', params],
    queryFn: () => getCustomerMovementsAction(id!, params),
    enabled: !!id,
  })
}
