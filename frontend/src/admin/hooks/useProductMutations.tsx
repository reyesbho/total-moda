import { useMutation, useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import { toast } from 'sonner'
import { createProductAction } from '@/admin/actions/products/createProduct.action'
import { updateProductAction } from '@/admin/actions/products/updateProduct.action'
import { deleteProductAction } from '@/admin/actions/products/deleteProduct.action'
import {
  createVariantAction,
  updateVariantAction,
  deleteVariantAction,
  generateBarcodeAction,
} from '@/admin/actions/products/variantActions.action'
import {
  addImageAction,
  deleteImageAction,
  uploadImageAction,
} from '@/admin/actions/products/imageActions.action'
import { extractErrorMessage } from '@/lib/api-error'

export function useCreateProduct() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createProductAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Producto creado correctamente')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useUpdateProduct(id: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Parameters<typeof updateProductAction>[1]) =>
      updateProductAction(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', id] })
      toast.success('Producto actualizado correctamente')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useDeleteProduct() {
  const queryClient = useQueryClient()
  const navigate = useNavigate()
  return useMutation({
    mutationFn: deleteProductAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Producto eliminado')
      navigate('/admin/products')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useCreateVariant(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Parameters<typeof createVariantAction>[1]) =>
      createVariantAction(productId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', productId] })
      toast.success('Variante creada')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useUpdateVariant(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, body }: { id: string; body: Parameters<typeof updateVariantAction>[1] }) =>
      updateVariantAction(id, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', productId] })
      toast.success('Variante actualizada')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useDeleteVariant(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteVariantAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', productId] })
      toast.success('Variante eliminada')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useGenerateBarcode() {
  return useMutation({
    mutationFn: generateBarcodeAction,
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useAddImage(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (body: Parameters<typeof addImageAction>[1]) => addImageAction(productId, body),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', productId] })
      toast.success('Imagen agregada')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useDeleteImage(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: (imageId: string) => deleteImageAction(productId, imageId),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', productId] })
      toast.success('Imagen eliminada')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}

export function useUploadAndRegisterImage(productId: string) {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: async ({ file, primary }: { file: File; primary: boolean }) => {
      const uploaded = await uploadImageAction({ file, entityType: 'PRODUCT', entityId: productId })
      return addImageAction(productId, { imageUrl: uploaded.url, primary })
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products', productId] })
      toast.success('Imagen subida')
    },
    onError: (error: unknown) => {
      toast.error(extractErrorMessage(error))
    },
  })
}
