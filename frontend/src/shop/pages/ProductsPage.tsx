import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { SlidersHorizontal, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Select, SelectItem } from '@/components/ui/select'
import { Sheet } from '@/components/ui/sheet'
import FilterSidebar from '@/shop/components/FilterSidebar'
import ProductsGrid from '@/shop/components/ProductsGrid'
import PageMeta from '@/shop/components/PageMeta'
import { useProducts } from '@/shop/hooks/useProducts'
import { useCatalogMeta } from '@/shop/hooks/useCatalogMeta'
import {
  SORT_OPTIONS,
  clearFilters,
  countActiveFilters,
  readFilters,
  writeFilters,
  type CatalogFilterValues,
} from '@/shop/lib/catalogFilters'

const PAGE_SIZE = 20

const ProductsPage: React.FC = () => {
  const [searchParams, setSearchParams] = useSearchParams()
  const [filtersOpen, setFiltersOpen] = useState(false)

  const page = Math.max(0, Number(searchParams.get('page')) || 0)
  const search = searchParams.get('search') ?? undefined
  const sortParam = searchParams.get('sort') ?? ''
  const sort = SORT_OPTIONS.some((o) => o.value === sortParam) ? sortParam : ''
  const filters = useMemo(() => readFilters(searchParams), [searchParams])

  const { data, isLoading, isFetching, error } = useProducts({
    page,
    size: PAGE_SIZE,
    search,
    sort: sort || undefined,
    ...filters,
  })
  const { categories, brands, filters: filterOptions } = useCatalogMeta()

  // setSearchParams((prev) => …) recibe los params del último render: dos cambios en el mismo tick
  // (p. ej. aplicar precio y cambiar el orden) se pisarían. Se acumulan aquí hasta que la URL se actualiza.
  const pendingParams = useRef<URLSearchParams | null>(null)
  useEffect(() => {
    pendingParams.current = null
  }, [searchParams])

  const updateParams = useCallback(
    (update: (current: URLSearchParams) => URLSearchParams) => {
      const next = update(new URLSearchParams(pendingParams.current ?? searchParams))
      pendingParams.current = next
      setSearchParams(next)
    },
    [searchParams, setSearchParams]
  )

  const handleFiltersChange = useCallback(
    (updates: Partial<CatalogFilterValues>) => updateParams((current) => writeFilters(current, updates)),
    [updateParams]
  )

  const handleClear = useCallback(() => updateParams(clearFilters), [updateParams])

  const handleClearSearch = () =>
    updateParams((current) => {
      current.delete('search')
      current.delete('page')
      return current
    })

  const handleSortChange = (value: string) =>
    updateParams((current) => {
      if (value) current.set('sort', value)
      else current.delete('sort')
      current.delete('page')
      return current
    })

  const handlePageChange = (newPage: number) => {
    updateParams((current) => {
      current.set('page', String(newPage))
      return current
    })
    window.scrollTo({ top: 0, behavior: 'smooth' })
  }

  const activeFilterCount = countActiveFilters(filters)
  const total = data?.totalElements ?? 0

  const sidebarProps = {
    categories: categories.data ?? [],
    brands: brands.data ?? [],
    options: filterOptions.data,
    values: filters,
    onChange: handleFiltersChange,
    onClear: handleClear,
  }

  const selectedCategoryName = categories.data?.find((c) => c.id === filters.categoryId)?.name
  const selectedSubcategoryName = filterOptions.data?.subcategories.find((s) => s.id === filters.subcategoryId)?.name
  const heading = selectedSubcategoryName ?? selectedCategoryName ?? 'Catálogo'
  const pageTitle = search ? `Resultados para "${search}"` : heading

  return (
    <>
      <PageMeta
        title={pageTitle}
        description={`${heading === 'Catálogo' ? 'Ropa y accesorios' : heading} en TotalModa: precios, tallas y disponibilidad en tienda.`}
        noIndex={Boolean(search)}
      />

      {/* Jumbotron */}
      <div className="py-8 bg-muted/30 px-4">
        <h1 className="text-2xl font-light text-center">{heading}</h1>
      </div>

      <div className="container mx-auto px-4 lg:px-8 py-8 flex gap-8">
        {/* Sidebar — escritorio */}
        <div className="hidden lg:block">
          <FilterSidebar {...sidebarProps} />
        </div>

        {/* Filtros — panel lateral en mobile */}
        <Sheet
          open={filtersOpen}
          onOpenChange={setFiltersOpen}
          title="Filtros"
          side="left"
          closeOnMediaQuery="(min-width: 1024px)"
        >
          <FilterSidebar {...sidebarProps} className="w-full" />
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
                <p className="text-sm text-muted-foreground" aria-live="polite">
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

            <div className="flex items-center gap-2">
              <Button variant="outline" size="sm" className="lg:hidden" onClick={() => setFiltersOpen(true)}>
                <SlidersHorizontal className="h-4 w-4" />
                Filtros
                {activeFilterCount > 0 && (
                  <span className="ml-1 rounded-full bg-primary px-1.5 text-[10px] font-semibold text-primary-foreground">
                    {activeFilterCount}
                  </span>
                )}
              </Button>

              <Select
                value={sort}
                onChange={(e) => handleSortChange(e.target.value)}
                aria-label="Ordenar productos"
                className="h-8 w-auto"
              >
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>

          <div className={isFetching && !isLoading ? 'opacity-60 transition-opacity' : 'transition-opacity'}>
            <ProductsGrid
              products={data?.content ?? []}
              totalElements={total}
              currentPage={page}
              totalPages={data?.totalPages ?? 0}
              isLoading={isLoading}
              showPagination
              onPageChange={handlePageChange}
            />
          </div>
        </div>
      </div>
    </>
  )
}

export default ProductsPage
