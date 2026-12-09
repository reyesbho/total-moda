import { useMutation, useQueryClient } from '@tanstack/react-query'
import { toast } from 'sonner'
import {
  createCategoryAction,
  updateCategoryAction,
  deleteCategoryAction,
} from '@/admin/actions/catalog/categoryActions.action'
import {
  createSubcategoryAction,
  updateSubcategoryAction,
  deleteSubcategoryAction,
} from '@/admin/actions/catalog/subcategoryActions.action'
import {
  createBrandAction,
  updateBrandAction,
  deleteBrandAction,
} from '@/admin/actions/catalog/brandActions.action'
import { extractErrorMessage } from '@/lib/api-error'

// ─── Categorías ────────────────────────────────────────────────────────────────

export function useCreateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createCategoryAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'catalog', 'categories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Categoría creada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useUpdateCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: number; name: string; description?: string; active: boolean }) =>
      updateCategoryAction(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Categoría actualizada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useDeleteCategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteCategoryAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'categories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Categoría eliminada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

// ─── Subcategorías ─────────────────────────────────────────────────────────────

export function useCreateSubcategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createSubcategoryAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'subcategories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'catalog', 'subcategories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Subcategoría creada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useUpdateSubcategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: number; categoryId: number; name: string; description?: string; active: boolean }) =>
      updateSubcategoryAction(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'subcategories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Subcategoría actualizada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useDeleteSubcategory() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteSubcategoryAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'subcategories'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Subcategoría eliminada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

// ─── Marcas ────────────────────────────────────────────────────────────────────

export function useCreateBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: createBrandAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'catalog', 'brands'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Marca creada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useUpdateBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...payload }: { id: number; name: string }) =>
      updateBrandAction(id, payload),
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Marca actualizada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}

export function useDeleteBrand() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: deleteBrandAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['admin', 'brands'] })
      void queryClient.invalidateQueries({ queryKey: ['admin', 'products'] })
      toast.success('Marca eliminada')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}
