import { totalModaApi } from '@/api/totalModa.api'
import type { Page } from '@/interfaces'

interface StockItem {
  id: string
  variantId: string
  quantity: number
  updatedAt: string
}

export type { StockItem }

interface GetStocksParams {
  page?: number
  size?: number
}

export async function getStocksAction(params: GetStocksParams = {}): Promise<Page<StockItem>> {
  const { page = 0, size = 20 } = params
  const query = new URLSearchParams({ page: String(page), size: String(size) })
  const { data } = await totalModaApi.get<Page<StockItem>>(`/api/v1/inventory/stocks?${query}`)
  return data
}
