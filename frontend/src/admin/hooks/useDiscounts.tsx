import { useQuery, useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import { getDiscountsAction } from '@/admin/actions/discounts/getDiscounts.action'
import {
  createDiscountAction,
  updateDiscountAction,
  deleteDiscountAction,
  type DiscountPayload,
} from '@/admin/actions/discounts/discountActions.action'
import { extractErrorMessage } from '@/lib/api-error'

const QUERY_KEY = ['admin', 'discounts'] as const

export function useDiscounts() {
  return useQuery({
    queryKey: QUERY_KEY,
    queryFn: getDiscountsAction,
  })
}

export function useCreateDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: DiscountPayload) => createDiscountAction(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('Descuento creado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useUpdateDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: DiscountPayload & { id: number }) =>
      updateDiscountAction(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('Descuento actualizado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useDeleteDiscount() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: number) => deleteDiscountAction(id),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: QUERY_KEY })
      toast.success('Descuento eliminado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}
