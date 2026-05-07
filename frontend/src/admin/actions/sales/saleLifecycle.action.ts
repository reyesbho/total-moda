import { totalModaApi } from '@/api/totalModa.api'
import type { Sale } from '@/interfaces'

export async function completeSaleAction(id: string): Promise<Sale> {
  const { data } = await totalModaApi.post<Sale>(`/api/v1/sales/${id}/complete`)
  return data
}

export async function cancelSaleAction(id: string): Promise<Sale> {
  const { data } = await totalModaApi.post<Sale>(`/api/v1/sales/${id}/cancel`)
  return data
}

export async function returnSaleAction(id: string): Promise<Sale> {
  const { data } = await totalModaApi.post<Sale>(`/api/v1/sales/${id}/return`)
  return data
}
