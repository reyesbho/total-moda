import { useQuery } from '@tanstack/react-query'
import { getCategoriesAction, getBrandsAction } from '@/shop/actions/getCatalogMeta.action'

const CATALOG_STALE_TIME = 1000 * 60 * 30 // 30 min — datos casi estáticos

export function useCategories() {
  return useQuery({
    queryKey: ['categories'],
    queryFn: getCategoriesAction,
    staleTime: CATALOG_STALE_TIME,
  })
}

export function useBrands() {
  return useQuery({
    queryKey: ['brands'],
    queryFn: getBrandsAction,
    staleTime: CATALOG_STALE_TIME,
  })
}

export function useCatalogMeta() {
  const categories = useCategories()
  const brands = useBrands()
  return { categories, brands }
}
