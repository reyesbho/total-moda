import { totalModaApi } from '@/api/totalModa.api'
import type { Page } from '@/interfaces'
import type { StockItem } from '@/admin/actions/inventory/getStocks.action'

/** Variante encontrada por nombre de producto, SKU o código de barras (GET /api/v1/variants/search). */
export interface InventoryVariant {
  id: string
  sku: string
  size: string
  color: string
  effectivePrice: number
  active: boolean
  productId: string
  productName: string
  basePrice: number
}

export async function searchInventoryVariantsAction(
  q: string,
  page: number,
  size: number
): Promise<Page<InventoryVariant>> {
  const { data } = await totalModaApi.get<Page<InventoryVariant>>('/api/v1/variants/search', {
    params: { q, page, size },
  })
  return data
}

/** Stock de varias variantes en una sola llamada; las que no tienen registro no vienen en la respuesta. */
export async function getStocksByVariantsAction(variantIds: string[]): Promise<StockItem[]> {
  const { data } = await totalModaApi.get<StockItem[]>('/api/v1/inventory/stocks/by-variants', {
    params: { variantIds: variantIds.join(',') },
  })
  return data
}
