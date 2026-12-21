import type { SaleStatus } from '@/interfaces'

export const SALE_STATUS_LABELS: Record<SaleStatus, string> = {
  DRAFT: 'Borrador',
  COMPLETED: 'Completada',
  CANCELLED: 'Cancelada',
  RETURNED: 'Devuelta',
}

export const SALE_STATUS_COLORS: Record<SaleStatus, string> = {
  DRAFT: 'bg-yellow-100 text-yellow-800',
  COMPLETED: 'bg-green-100 text-green-800',
  CANCELLED: 'bg-gray-100 text-gray-600',
  RETURNED: 'bg-red-100 text-red-800',
}

export const PAYMENT_LABELS: Record<string, string> = {
  CASH: 'Efectivo',
  CARD: 'Tarjeta',
  TRANSFER: 'Transferencia',
  MIXED: 'Mixto',
}

export const PAYMENT_COLORS: Record<string, string> = {
  CASH: 'bg-green-100 text-green-800',
  CARD: 'bg-blue-100 text-blue-800',
  TRANSFER: 'bg-purple-100 text-purple-800',
  MIXED: 'bg-orange-100 text-orange-800',
}

export const SALE_STATUS_FILTER_OPTIONS: { value: SaleStatus | ''; label: string }[] = [
  { value: '', label: 'Todos' },
  { value: 'DRAFT', label: 'Borrador' },
  { value: 'COMPLETED', label: 'Completada' },
  { value: 'CANCELLED', label: 'Cancelada' },
  { value: 'RETURNED', label: 'Devuelta' },
]
