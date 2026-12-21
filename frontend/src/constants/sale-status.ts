import type { BadgeVariant } from '@/components/ui/badge'
import type { SaleStatus } from '@/interfaces'

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  DRAFT: 'Borrador',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  RETURNED: 'Devuelta',
}

/** Variante de Badge por estado: borrador pendiente (aviso), completada (éxito)… */
export const SALE_STATUS_VARIANT: Record<SaleStatus, BadgeVariant> = {
  DRAFT: 'warning',
  COMPLETED: 'success',
  CANCELLED: 'secondary',
  RETURNED: 'destructive',
}

export const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
  MIXED: 'Mixto',
}


export const SALE_STATUS_FILTER_OPTIONS: { value: SaleStatus | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'DRAFT', label: 'Borrador' },
  { value: 'COMPLETED', label: 'Completada' },
  { value: 'CANCELLED', label: 'Cancelada' },
  { value: 'RETURNED', label: 'Devuelta' },
]
