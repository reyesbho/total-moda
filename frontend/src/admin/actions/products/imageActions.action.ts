import type { ProductImage } from '@/interfaces'
import { totalModaApi } from '@/api/totalModa.api'

export interface AddImageBody {
  imageUrl: string
  displayOrder?: number
  primary?: boolean
}

export interface UploadImageResponse {
  id: string
  url: string
  originalFilename: string
  storedKey: string
  contentType: string
  sizeBytes: number
  entityType: string
  entityId: string
  uploadedBy: string
  uploadedAt: string
  active: boolean
}

export interface UploadImageBody {
  file: File
  entityType: 'PRODUCT' | 'VARIANT' | 'BRAND' | 'USER_AVATAR'
  entityId: string
}

export async function uploadImageAction(body: UploadImageBody): Promise<UploadImageResponse> {
  const formData = new FormData()
  formData.append('file', body.file)
  formData.append('entityType', body.entityType)
  formData.append('entityId', body.entityId)
  const { data } = await totalModaApi.post<UploadImageResponse>('/api/v1/images/upload', formData)
  return data
}

export async function addImageAction(
  productId: string,
  body: AddImageBody
): Promise<ProductImage> {
  const { data } = await totalModaApi.post<ProductImage>(
    `/api/v1/products/${productId}/images`,
    body
  )
  return data
}

export async function deleteImageAction(
  productId: string,
  imageId: string
): Promise<void> {
  await totalModaApi.delete(`/api/v1/products/${productId}/images/${imageId}`)
}
