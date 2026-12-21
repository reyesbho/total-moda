import type { CreditMovementType } from '@/interfaces'

export const CREDIT_MOVEMENT_LABELS: Record<CreditMovementType, string> = {
  CHARGE: 'Cargo',
  PAYMENT: 'Abono',
  ADJUSTMENT: 'Ajuste',
  REVERSAL: 'Reversión',
}

export const CREDIT_MOVEMENT_COLORS: Record<CreditMovementType, string> = {
  CHARGE: 'bg-red-100 text-red-800',
  PAYMENT: 'bg-green-100 text-green-800',
  ADJUSTMENT: 'bg-yellow-100 text-yellow-800',
  REVERSAL: 'bg-gray-100 text-gray-600',
}
