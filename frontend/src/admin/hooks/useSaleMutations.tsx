import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { createSaleAction } from '@/admin/actions/sales/createSale.action'
import { addSaleItemAction, removeSaleItemAction } from '@/admin/actions/sales/saleItemActions.action'
import {
  completeSaleAction,
  cancelSaleAction,
  returnSaleAction,
} from '@/admin/actions/sales/saleLifecycle.action'
import { invalidateCustomerQueries } from '@/admin/hooks/useCustomerMutations'
import type { PaymentMethod } from '@/interfaces'
import { extractErrorMessage } from '@/lib/api-error'

interface CreateSaleVariables {
  paymentMethod: PaymentMethod
  notes?: string
  customerId?: string
}

export function useCreateSale(onCreated: (saleId: string) => void) {
  return useMutation({
    mutationFn: (variables: CreateSaleVariables) => createSaleAction(variables),
    onSuccess: (sale) => {
      onCreated(sale.id)
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useAddSaleItem(saleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ variantId, quantity }: { variantId: string; quantity: number }) =>
      addSaleItemAction(saleId, { variantId, quantity }),
    onSuccess: (updatedSale) => {
      queryClient.setQueryData(['sale', updatedSale.id], updatedSale)
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useRemoveSaleItem(saleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (itemId: string) => removeSaleItemAction(saleId, itemId),
    onSuccess: (updatedSale) => {
      queryClient.setQueryData(['sale', updatedSale.id], updatedSale)
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useCompleteSale(saleId: string) {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: (body?: { creditAmount?: number }) => completeSaleAction(saleId, body),
    onSuccess: (sale) => {
      void queryClient.invalidateQueries({ queryKey: ['sale', saleId] })
      void queryClient.invalidateQueries({ queryKey: ['sales'] })
      if (sale.customerId) {
        invalidateCustomerQueries(queryClient, sale.customerId)
      }
      toast.success('Venta completada')
      navigate(`/admin/sales/${saleId}`)
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useCancelSale(saleId: string, role: 'ADMIN' | 'CAJERO') {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: () => cancelSaleAction(saleId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['sale', saleId] })
      void queryClient.invalidateQueries({ queryKey: ['sales'] })
      toast.success('Venta cancelada')
      navigate(role === 'CAJERO' ? '/admin/sales/my' : '/admin/sales')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useReturnSale(saleId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: () => returnSaleAction(saleId),
    onSuccess: (sale) => {
      void queryClient.invalidateQueries({ queryKey: ['sale', saleId] })
      if (sale.customerId) {
        invalidateCustomerQueries(queryClient, sale.customerId)
      }
      toast.success('Devolución registrada')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}
