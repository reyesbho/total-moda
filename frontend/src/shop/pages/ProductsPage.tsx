import { useCallback } from 'react'
import { useSearchParams } from 'react-router-dom'
import FilterSidebar from '@/shop/components/FilterSidebar'
import ProductsGrid from '@/shop/components/ProductsGrid'
import { useProducts } from '@/shop/hooks/useProducts'
import { useCatalogMeta } from '@/shop/hooks/useCatalogMeta'

function parseOptionalInt(value: string | null): number | undefined {
  if (!value) return undefined
  const n = parseInt(value, 10)
  return isNaN(n) ? undefined : n
}

const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()

  const page = parseOptionalInt(searchParams.get('page')) ?? 0
  const categoryId = parseOptionalInt(searchParams.get('categoryId'))
  const brandId = parseOptionalInt(searchParams.get('brandId'))
  const search = searchParams.get('search') ?? undefined

  const { data, isLoading, error } = useProducts({ page, size: 20, categoryId, brandId, search })
  const { categories, brands } = useCatalogMeta()

  const updateParam = useCallback(
    (updates: Record<string, string | undefined>) => {
      setSearchParams((prev) => {
        const next = new URLSearchParams(prev)
        for (const [key, value] of Object.entries(updates)) {
          if (value != null) {
            next.set(key, value)
          } else {
            next.delete(key)
          }
        }
        return next
      })
    },
    [setSearchParams]
  )

  const handleCategoryChange = (id: number | undefined) => {
    updateParam({ categoryId: id != null ? String(id) : undefined, page: undefined })
  }

  const handleBrandChange = (id: number | undefined) => {
    updateParam({ brandId: id != null ? String(id) : undefined, page: undefined })
  }

  const handleClear = () => {
    setSearchParams((prev) => {
      const next = new URLSearchParams(prev)
      next.delete('categoryId')
      next.delete('brandId')
      next.delete('page')
      return next
    })
  }

  const handlePageChange = (newPage: number) => {
    updateParam({ page: String(newPage) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  return (
    <>
      {/* Jumbotron */}
      <div className="py-8 bg-muted/30 px-4">
        <h1 className="text-2xl font-light text-center">Catálogo</h1>
      </div>

      <div className="container mx-auto px-4 lg:px-8 py-8 flex gap-8">
        {/* Sidebar — oculto en mobile */}
        <div className="hidden lg:block">
          <FilterSidebar
            categories={categories.data ?? []}
            brands={brands.data ?? []}
            selectedCategoryId={categoryId}
            selectedBrandId={brandId}
            onCategoryChange={handleCategoryChange}
            onBrandChange={handleBrandChange}
            onClear={handleClear}
          />
        </div>

        {/* Contenido principal */}
        <div className="flex-1 min-w-0">
          {error && (
            <p className="text-sm text-destructive mb-4">
              Error al cargar productos: {(error as Error).message}
            </p>
          )}
          {!isLoading && (
            <p className="text-sm text-muted-foreground mb-4">
              {data?.totalElements ?? 0} producto{(data?.totalElements ?? 0) !== 1 ? 's' : ''} encontrado{(data?.totalElements ?? 0) !== 1 ? 's' : ''}
            </p>
          )}
          <ProductsGrid
            products={data?.content ?? []}
            totalElements={data?.totalElements ?? 0}
            currentPage={page}
            totalPages={data?.totalPages ?? 0}
            isLoading={isLoading}
            showPagination
            onPageChange={handlePageChange}
          />
        </div>
      </div>
    </>
  )
}

export default ProductsPage
