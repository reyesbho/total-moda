import { totalModaApi } from '@/api/totalModa.api'
import type { StockResponse } from '@/interfaces'

interface AdjustStockBody {
  variantId: string
  quantity: number
  notes?: string
}

export async function adjustStockAction(body: AdjustStockBody): Promise<StockResponse> {
  const { data } = await totalModaApi.put<StockResponse>('/api/v1/inventory/stocks/adjust', body)
  return data
}
