import { totalModaApi } from '@/api/totalModa.api'
import type { Sale } from '@/interfaces'

export async function getSaleAction(id: string): Promise<Sale> {
  const { data } = await totalModaApi.get<Sale>(`/api/v1/sales/${id}`)
  return data
}
