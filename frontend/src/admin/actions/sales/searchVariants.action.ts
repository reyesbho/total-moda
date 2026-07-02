import { totalModaApi } from '@/api/totalModa.api'
import type { Page, ProductSummary, VariantDetail, VariantSearchResult } from '@/interfaces'

export async function searchVariantBySkuAction(sku: string): Promise<VariantDetail> {
  const { data } = await totalModaApi.get<VariantDetail>(`/api/v1/variants/sku/${encodeURIComponent(sku)}`)
  return data
}

export async function searchVariantByBarcodeAction(barcode: string): Promise<VariantDetail> {
  const { data } = await totalModaApi.get<VariantDetail>(
    `/api/v1/variants/barcode/${encodeURIComponent(barcode)}`
  )
  return data
}

export async function searchVariantsByNameAction(productName: string): Promise<Page<VariantSearchResult>> {
  const { data } = await totalModaApi.get<Page<VariantSearchResult>>('/api/v1/products/variants/search', {
    params: { productName, size: 20 },
  })
  return data
}

export async function searchProductsAction(query: string): Promise<Page<ProductSummary>> {
  const { data } = await totalModaApi.get<Page<ProductSummary>>('/api/v1/products', {
    params: { search: query, size: 10 },
  })
  return data
}
