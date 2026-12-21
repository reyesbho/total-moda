import { useMutation, useQueryClient, type QueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  createCustomerAction,
  updateCustomerAction,
  deactivateCustomerAction,
} from '@/admin/actions/customers/customerActions.action'
import {
  registerPaymentAction,
  registerAdjustmentAction,
} from '@/admin/actions/customers/creditMovementActions.action'
import type { CustomerPayload } from '@/interfaces'
import { extractErrorMessage } from '@/lib/api-error'

// Invalida detalle + balance + movimientos de un cliente (por prefijo de queryKey) y la lista.
// Se exporta para reutilizarse desde useSaleMutations cuando una venta con customerId
// se completa o se devuelve (esas acciones también mutan el saldo del cliente).
export function invalidateCustomerQueries(queryClient: QueryClient, customerId: string) {
  void queryClient.invalidateQueries({ queryKey: ['customer', customerId] })
  void queryClient.invalidateQueries({ queryKey: ['customers'] })
}

export function useCreateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (payload: CustomerPayload) => createCustomerAction(payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['customers'] })
      toast.success('Cliente creado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useUpdateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: CustomerPayload & { id: string }) =>
      updateCustomerAction(id, payload),
    onSuccess: (customer) => {
      invalidateCustomerQueries(queryClient, customer.id)
      toast.success('Cliente actualizado correctamente')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useDeactivateCustomer() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (id: string) => deactivateCustomerAction(id),
    onSuccess: (_, id) => {
      invalidateCustomerQueries(queryClient, id)
      toast.success('Cliente desactivado')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

interface CreditMovementVariables {
  customerId: string
  amount: number
  referenceNote?: string
}

export function useRegisterPayment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ customerId, ...body }: CreditMovementVariables) =>
      registerPaymentAction(customerId, body),
    onSuccess: (_, { customerId }) => {
      invalidateCustomerQueries(queryClient, customerId)
      toast.success('Abono registrado')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useRegisterAdjustment() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ customerId, ...body }: CreditMovementVariables) =>
      registerAdjustmentAction(customerId, body),
    onSuccess: (_, { customerId }) => {
      invalidateCustomerQueries(queryClient, customerId)
      toast.success('Ajuste registrado')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}
