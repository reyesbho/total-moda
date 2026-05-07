import { useQuery } from '@tanstack/react-query'
import { getCategoriesAction } from '@/admin/actions/catalog/getCategories.action'
import { getSubcategoriesAction } from '@/admin/actions/catalog/getSubcategories.action'
import { getBrandsAction } from '@/admin/actions/catalog/getBrands.action'

interface UseAdminCatalogMetaParams {
  categoryId?: number
}

export function useAdminCatalogMeta({ categoryId }: UseAdminCatalogMetaParams = {}) {
  const categories = useQuery({
    queryKey: ['admin', 'catalog', 'categories'],
    queryFn: getCategoriesAction,
    staleTime: Infinity,
  })

  const subcategories = useQuery({
    queryKey: ['admin', 'catalog', 'subcategories', categoryId],
    queryFn: () => getSubcategoriesAction(categoryId),
    staleTime: Infinity,
  })

  const brands = useQuery({
    queryKey: ['admin', 'catalog', 'brands'],
    queryFn: getBrandsAction,
    staleTime: Infinity,
  })

  return { categories, subcategories, brands }
}
