import { useCallback, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Sheet } from '@/components/ui/sheet'
import FilterSidebar from '@/shop/components/FilterSidebar'
import ProductsGrid from '@/shop/components/ProductsGrid'
import { useProducts } from '@/shop/hooks/useProducts'
import { useCatalogMeta } from '@/shop/hooks/useCatalogMeta'
import PageMeta from '@/shop/components/PageMeta'

function parseOptionalInt(value: string | null): number | undefined {
  if (!value) return undefined
  const n = parseInt(value, 10)
  return isNaN(n) ? undefined : n
}

const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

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

  const handleClearSearch = () => {
    updateParam({ search: undefined, page: undefined })
  }

  const activeFilterCount = (categoryId != null ? 1 : 0) + (brandId != null ? 1 : 0)
  const total = data?.totalElements ?? 0

  const filterSidebarProps = {
    categories: categories.data ?? [],
    brands: brands.data ?? [],
    selectedCategoryId: categoryId,
    selectedBrandId: brandId,
    onCategoryChange: handleCategoryChange,
    onBrandChange: handleBrandChange,
    onClear: handleClear,
  }

  const handlePageChange = (newPage: number) => {
    updateParam({ page: String(newPage) })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const selectedCategoryName = categories.data?.find((c) => c.id === categoryId)?.name
  const pageTitle = search
    ? `Resultados para "${search}"`
    : selectedCategoryName ?? 'Catálogo'

  return (
    <>
      <PageMeta
        title={pageTitle}
        description={`${selectedCategoryName ?? 'Ropa y accesorios'} en TotalModa: precios, tallas y disponibilidad en tienda.`}
        noIndex={Boolean(search)}
      />

      {/* Jumbotron */}
      <div className="py-8 bg-muted/30 px-4">
        <h1 className="text-2xl font-light text-center">Catálogo</h1>
      </div>

      <div className="container mx-auto px-4 lg:px-8 py-8 flex gap-8">
        {/* Sidebar — oculto en mobile */}
        <div className="hidden lg:block">
          <FilterSidebar {...filterSidebarProps} />
        </div>

        {/* Filtros — panel lateral en mobile */}
        <Sheet
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          title="Filtros"
          side="left"
          closeOnMediaQuery="(min-width: 1024px)"
        >
          <FilterSidebar {...filterSidebarProps} className="w-full" />
          <Button className="w-full mt-6" onClick={() => setFiltersOpen(false)}>
            Ver {total} producto{total !== 1 ? 's' : ''}
          </Button>
        </Sheet>

        {/* Contenido principal */}
        <div className="flex-1 min-w-0">
          {error && (
            <p className="text-sm text-destructive mb-4">
              Error al cargar productos: {(error as Error).message}
            </p>
          )}
          <div className="flex flex-wrap items-center justify-between gap-3 mb-4">
            <div className="flex flex-wrap items-center gap-2">
              {!isLoading && (
                <p className="text-sm text-muted-foreground">
                  {total} producto{total !== 1 ? 's' : ''} encontrado{total !== 1 ? 's' : ''}
                </p>
              )}
              {search && (
                <span className="inline-flex items-center gap-1 rounded-full bg-muted px-3 py-1 text-xs">
                  “{search}”
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="rounded-full p-0.5 hover:bg-background"
                    aria-label="Quitar búsqueda"
                  >
                    <X className="h-3 w-3" />
                  </button>
                </span>
              )}
            </div>

            <Button
              variant="outline"
              size="sm"
              className="lg:hidden"
              onClick={() => setFiltersOpen(true)}
            >
              <SlidersHorizontal className="h-4 w-4" />
              Filtros
              {activeFilterCount > 0 && (
                <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                  {activeFilterCount}
                </span>
              )}
            </Button>
          </div>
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
