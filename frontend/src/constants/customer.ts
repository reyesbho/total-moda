import type { BadgeVariant } from '@/components/ui/badge'
import type { CreditMovementType } from '@/interfaces'

export const CREDIT_MOVEMENT_LABELS: Record<CreditMovementType, string> = {
  CHARGE: 'Cargo',
  PAYMENT: 'Abono',
  ADJUSTMENT: 'Ajuste',
  REVERSAL: 'Reversión',
}

/** Cargo aumenta la deuda (destructive), abono la reduce (success). */
export const CREDIT_MOVEMENT_VARIANT: Record<CreditMovementType, BadgeVariant> = {
  CHARGE: 'destructive',
  PAYMENT: 'success',
  ADJUSTMENT: 'warning',
  REVERSAL: 'secondary',
}
