import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import type { AxiosError } from 'axios'
import { getStocksAction } from '@/admin/actions/inventory/getStocks.action'
import { getVariantAction } from '@/admin/actions/inventory/getVariant.action'
import { adjustStockAction } from '@/admin/actions/inventory/adjustStock.action'

interface ApiErrorBody {
  detail?: string
  title?: string
}

function extractErrorMessage(error: unknown): string {
  const axiosError = error as AxiosError<ApiErrorBody>
  return (
    axiosError.response?.data?.detail ??
    axiosError.response?.data?.title ??
    'Error inesperado'
  )
}

interface UseStocksParams {
  page?: number
  size?: number
}

export function useStocks(params: UseStocksParams = {}) {
  return useQuery({
    queryKey: ['inventory', 'stocks', params],
    queryFn: () => getStocksAction(params),
  })
}

export function useVariant(variantId: string) {
  return useQuery({
    queryKey: ['variants', variantId],
    queryFn: () => getVariantAction(variantId),
  })
}

export function useAdjustStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: adjustStockAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'stocks'] })
      toast.success('Stock actualizado')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}
