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

      <div className="border-b bg-canvas">
        <div className="shop-container py-8 sm:py-10">
          <h1 className="text-[1.75rem] font-semibold tracking-tight sm:text-4xl">{search ? `“${search}”` : heading}</h1>
          <p className="mt-1.5 text-sm text-muted-foreground" aria-live="polite">
            {isLoading
              ? 'Buscando productos…'
              : search
                ? `${total} ${total === 1 ? 'resultado' : 'resultados'} en el catálogo`
                : `${total} ${total === 1 ? 'producto' : 'productos'}`}
          </p>
        </div>
      </div>

      <div className="shop-container flex gap-10 py-8">
        {/* Sidebar — escritorio */}
        <div className="hidden w-60 shrink-0 lg:block">
          <div className="sticky top-24 max-h-[calc(100svh-7rem)] overflow-y-auto pb-6 pr-2">
            <FilterSidebar {...sidebarProps} className="w-full" />
          </div>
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
          <div className="sticky bottom-0 -mx-4 -mb-4 mt-6 border-t bg-background p-4">
            <Button className="w-full" size="lg" onClick={() => setFiltersOpen(false)}>
              Ver {total} producto{total !== 1 ? 's' : ''}
            </Button>
          </div>
        </Sheet>

        {/* Contenido principal */}
        <div className="flex-1 min-w-0">
          <div className="mb-6 flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-2">
              {search && (
                <span className="inline-flex items-center gap-1.5 rounded-md border bg-card py-1 pl-2.5 pr-1 text-[13px]">
                  Búsqueda: <span className="font-medium">{search}</span>
                  <button
                    type="button"
                    onClick={handleClearSearch}
                    className="flex size-6 items-center justify-center rounded text-muted-foreground hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    aria-label="Quitar búsqueda"
                  >
                    <X className="size-3.5" />
                  </button>
                </span>
              )}
              {activeFilterCount > 0 && (
                <Button variant="ghost" size="sm" className="text-muted-foreground" onClick={handleClear}>
                  Limpiar filtros ({activeFilterCount})
                </Button>
              )}
            </div>

            <div className="flex items-center gap-2">
              <Button variant="outline" className="lg:hidden" onClick={() => setFiltersOpen(true)} aria-expanded={filtersOpen}>
                <SlidersHorizontal />
                Filtros
                {activeFilterCount > 0 && (
                  <span className="flex size-5 items-center justify-center rounded-full bg-primary text-[11px] font-semibold text-primary-foreground">
                    {activeFilterCount}
                    <span className="sr-only"> activos</span>
                  </span>
                )}
              </Button>

              <Select
                value={sort}
                onChange={(e) => handleSortChange(e.target.value)}
                aria-label="Ordenar productos"
                containerClassName="w-auto"
              >
                {SORT_OPTIONS.map((option) => (
                  <SelectItem key={option.value} value={option.value}>
                    {option.label}
                  </SelectItem>
                ))}
              </Select>
            </div>
          </div>

          <div
            className={isFetching && !isLoading ? 'opacity-60 transition-opacity' : 'transition-opacity'}
            aria-busy={isFetching || undefined}
          >
            <ProductsGrid
              products={data?.content ?? []}
              totalElements={total}
              currentPage={page}
              totalPages={data?.totalPages ?? 0}
              isLoading={isLoading}
              error={error}
              showPagination
              onPageChange={handlePageChange}
              emptyTitle={search ? `Sin resultados para “${search}”` : 'No hay productos con estos filtros'}
              emptyDescription={
                search
                  ? 'Revisa la ortografía o busca algo más general, como “blusa” o “pantalón”.'
                  : 'Quita algún filtro para ver más opciones.'
              }
              emptyAction={
                search || activeFilterCount > 0 ? (
                  <>
                    {search && <Button variant="outline" size="sm" onClick={handleClearSearch}>Quitar búsqueda</Button>}
                    {activeFilterCount > 0 && <Button variant="outline" size="sm" onClick={handleClear}>Limpiar filtros</Button>}
                  </>
                ) : undefined
              }
            />
          </div>
        </div>
      </div>
    </>
  )
}

export default ProductsPage
