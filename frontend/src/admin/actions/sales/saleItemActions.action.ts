import { totalModaApi } from '@/api/totalModa.api'
import type { Sale } from '@/interfaces'

interface AddSaleItemBody {
  variantId: string
  quantity: number
}

export async function addSaleItemAction(saleId: string, body: AddSaleItemBody): Promise<Sale> {
  const { data } = await totalModaApi.post<Sale>(`/api/v1/sales/${saleId}/items`, body)
  return data
}

export async function removeSaleItemAction(saleId: string, itemId: string): Promise<Sale> {
  const { data } = await totalModaApi.delete<Sale>(`/api/v1/sales/${saleId}/items/${itemId}`)
  return data
}
