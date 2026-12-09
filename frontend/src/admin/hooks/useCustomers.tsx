import { useQuery } from '@tanstack/react-query'
import { getCustomersAction } from '@/admin/actions/customers/getCustomers.action'

interface UseCustomersParams {
  search?: string
  page?: number
  size?: number
}

export function useCustomers(params: UseCustomersParams = {}) {
  return useQuery({
    queryKey: ['customers', params],
    queryFn: () => getCustomersAction(params),
  })
}
