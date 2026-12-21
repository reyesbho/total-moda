import { totalModaApi } from '@/api/totalModa.api'
import type { Sale, PaymentMethod } from '@/interfaces'

interface CreateSaleBody {
  paymentMethod: PaymentMethod
  notes?: string
  customerId?: string
}

export async function createSaleAction(body: CreateSaleBody): Promise<Sale> {
  const { data } = await totalModaApi.post<Sale>('/api/v1/sales', body)
  return data
}
