import type { VariantDetail } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export interface VariantBody {
  size: string
  color: string
  sku: string
  barcode?: string | null
  priceOverride?: number
  active: boolean
}

export async function createVariantAction(
  productId: string,
  body: VariantBody
): Promise<VariantDetail> {
  const { data } = await totalModaApi.post<VariantDetail>(
    `/api/v1/products/${productId}/variants`,
    body
  )
  return data
}

export async function updateVariantAction(
  id: string,
  body: VariantBody
): Promise<VariantDetail> {
  const { data } = await totalModaApi.put<VariantDetail>(`/api/v1/variants/${id}`, body)
  return data
}

export async function deleteVariantAction(id: string): Promise<void> {
  await totalModaApi.delete(`/api/v1/variants/${id}`)
}

export async function generateBarcodeAction(): Promise<string> {
  const { data } = await totalModaApi.get<{ barcode: string }>('/api/v1/barcodes/generate')
  return data.barcode
}
