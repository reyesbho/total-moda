import { totalModaApi } from '@/api/totalModa.api'

interface VariantDetail {
  variantId: string
  productId: string
  productName: string
  size: string
  color: string
  sku: string
  barcode: string | null
  effectivePrice: number
  active: boolean
}

export type { VariantDetail }

export async function getVariantAction(variantId: string): Promise<VariantDetail> {
  const { data } = await totalModaApi.get<VariantDetail>(`/api/v1/variants/${variantId}`)
  return data
}
