import { clsx, type ClassValue } from 'clsx'
import { twMerge } from 'tailwind-merge'

export function cn(...inputs: ClassValue[]) {
  return twMerge(clsx(inputs))
}

export function currencyFormatter(value: number | null | undefined): string {
  if (value == null) return '—'
  return value.toLocaleString('es-MX', { style: 'currency', currency: 'MXN' })
}

export function formatDate(value: string | null | undefined): string {
  if (!value) return '—'
  return new Date(value).toLocaleDateString('es-MX')
}
