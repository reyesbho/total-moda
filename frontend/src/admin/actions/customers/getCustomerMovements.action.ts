import { totalModaApi } from '@/api/totalModa.api'
import type { CreditMovement, Page } from '@/interfaces'

interface GetCustomerMovementsParams {
  page?: number
  size?: number
}

export async function getCustomerMovementsAction(
  id: string,
  params: GetCustomerMovementsParams = {}
): Promise<Page<CreditMovement>> {
  const { page = 0, size = 20 } = params
  const { data } = await totalModaApi.get<Page<CreditMovement>>(
    `/api/v1/customers/${id}/movements`,
    { params: { page, size } }
  )
  return data
}
