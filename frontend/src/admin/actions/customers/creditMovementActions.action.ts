import { totalModaApi } from '@/api/totalModa.api'
import type { CreditMovement } from '@/interfaces'

interface CreditMovementBody {
  amount: number
  referenceNote?: string
}

// Registra un abono del cliente (reduce currentBalance). ADMIN + CAJERO.
export async function registerPaymentAction(
  customerId: string,
  body: CreditMovementBody
): Promise<CreditMovement> {
  const { data } = await totalModaApi.post<CreditMovement>(
    `/api/v1/customers/${customerId}/payments`,
    body
  )
  return data
}

// Ajuste manual del saldo (positivo aumenta la deuda, negativo la reduce/condona). Solo ADMIN.
export async function registerAdjustmentAction(
  customerId: string,
  body: CreditMovementBody
): Promise<CreditMovement> {
  const { data } = await totalModaApi.post<CreditMovement>(
    `/api/v1/customers/${customerId}/adjustments`,
    body
  )
  return data
}
