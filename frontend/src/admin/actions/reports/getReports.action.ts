import { totalModaApi } from '@/api/totalModa.api'

export interface SalesReportParams {
  startDate?: string
  endDate?: string
}

export async function downloadSalesReportAction(params: SalesReportParams = {}): Promise<Blob> {
  const { data } = await totalModaApi.get<Blob>('/api/v1/reports/sales', {
    responseType: 'blob',
    params,
  })
  return data
}

export async function downloadInventoryReportAction(): Promise<Blob> {
  const { data } = await totalModaApi.get<Blob>('/api/v1/reports/inventory', {
    responseType: 'blob',
  })
  return data
}
