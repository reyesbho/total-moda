import { currencyFormatter } from '@/lib/utils'

export type CreditAmountResult =
  | { ok: true; amount: number | undefined }
  | { ok: false; error: string }

/**
 * Valida el monto a crédito ("fiado") que el cajero captura al completar una venta.
 * Vacío = venta sin crédito (`amount: undefined`). Debe estar entre 0 y el total de la venta.
 */
export function parseCreditAmount(raw: string, saleTotal: number): CreditAmountResult {
  const trimmed = raw.trim()
  if (!trimmed) return { ok: true, amount: undefined }

  const amount = Number(trimmed)
  if (Number.isNaN(amount) || amount < 0 || amount > saleTotal) {
    return { ok: false, error: `El monto a crédito debe estar entre 0 y ${currencyFormatter(saleTotal)}` }
  }
  return { ok: true, amount }
}
