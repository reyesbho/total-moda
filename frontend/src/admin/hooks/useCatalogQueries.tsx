import { useQuery } from '@tanstack/react-query'
import { getCategoriesAction } from '@/admin/actions/catalog/getCategories.action'
import { getSubcategoriesAction } from '@/admin/actions/catalog/getSubcategories.action'
import { getBrandsAction } from '@/admin/actions/catalog/getBrands.action'

const FIVE_MINUTES = 5 * 60 * 1000

export function useCategories() {
  return useQuery({
    queryKey: ['admin', 'categories'],
    queryFn: getCategoriesAction,
    staleTime: FIVE_MINUTES,
  })
}

export function useSubcategories() {
  return useQuery({
    queryKey: ['admin', 'subcategories'],
    queryFn: () => getSubcategoriesAction(),
    staleTime: FIVE_MINUTES,
  })
}

export function useBrands() {
  return useQuery({
    queryKey: ['admin', 'brands'],
    queryFn: getBrandsAction,
    staleTime: FIVE_MINUTES,
  })
}
