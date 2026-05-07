import { totalModaApi } from '@/api/totalModa.api'

export async function deleteProductAction(id: string): Promise<void> {
  await totalModaApi.delete(`/api/v1/products/${id}`)
}
