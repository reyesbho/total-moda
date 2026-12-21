import { AlertCircle, ChevronLeft, ChevronRight, Shirt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import ProductCard from '@/shop/components/ProductCard'
import { EmptyState } from '@/components/custom/EmptyState'
import { cn } from '@/lib/utils'
import type { ProductSummary } from '@/interfaces'

interface ProductsGridProps {
  products: ProductSummary[]
  totalElements: number
  currentPage: number
  totalPages: number
  isLoading?: boolean
  showPagination?: boolean
  onPageChange?: (page: number) => void
  /** Error de la consulta: se muestra en lugar de "sin productos". */
  error?: unknown
  /** `catalog` deja sitio a la barra de filtros; `wide` ocupa todo el ancho. */
  columns?: 'catalog' | 'wide'
  emptyTitle?: string
  emptyDescription?: string
  emptyAction?: React.ReactNode
}

const GRID_CLASSES = {
  catalog: 'grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3',
  wide: 'grid grid-cols-2 gap-x-4 gap-y-8 sm:gap-x-6 md:grid-cols-3 xl:grid-cols-4',
} as const

function SkeletonCard() {
  return (
    <div className="space-y-3">
      <Skeleton className="aspect-[4/5] rounded-xl" />
      <Skeleton className="h-4 w-3/4" />
      <Skeleton className="h-3 w-1/2" />
      <Skeleton className="h-5 w-1/3" />
    </div>
  )
}

const ProductsGrid: React.FC<ProductsGridProps> = ({
  products,
  totalElements,
  currentPage,
  totalPages,
  isLoading = false,
  showPagination = true,
  onPageChange,
  error,
  columns = 'catalog',
  emptyTitle = 'No encontramos productos',
  emptyDescription,
  emptyAction,
}) => {
  const gridClass = GRID_CLASSES[columns]

  if (isLoading) {
    return (
      <div className={gridClass} role="status" aria-label="Cargando productos">
        {Array.from({ length: columns === 'wide' ? 8 : 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }
  if (error) {
    return (
      <EmptyState
        tone="error"
        icon={AlertCircle}
        title="No pudimos cargar los productos"
        description="Revisa tu conexión y recarga la página."
        action={<Button variant="outline" size="sm" onClick={() => window.location.reload()}>Recargar</Button>}
        className="rounded-xl border border-dashed"
      />
    )
  }
  if (totalElements === 0) {
    return (
      <EmptyState
        icon={Shirt}
        title={emptyTitle}
        description={emptyDescription}
        action={emptyAction}
        className="rounded-xl border border-dashed py-16"
      />
    )
  }

  const pageNumbers = buildPageNumbers(currentPage, totalPages)

  return (
    <div className="space-y-10">
      <div className={cn(gridClass)}>
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {showPagination && totalPages > 1 && onPageChange && (
        <nav
          className="flex flex-wrap items-center justify-center gap-1"
          aria-label="Paginación de productos"
        >
          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 0}
            aria-label="Página anterior"
          >
            <ChevronLeft />
          </Button>

          {pageNumbers.map((entry, i) =>
            entry === 'ellipsis' ? (
              <span key={`ellipsis-${i}`} className="px-2 text-muted-foreground text-sm select-none">
                …
              </span>
            ) : (
              <Button
                key={entry}
                variant={entry === currentPage ? 'default' : 'outline'}
                size="icon"
                onClick={() => onPageChange(entry as number)}
                aria-current={entry === currentPage ? 'page' : undefined}
              >
                {(entry as number) + 1}
              </Button>
            )
          )}

          <Button
            variant="outline"
            size="icon"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
            aria-label="Página siguiente"
          >
            <ChevronRight />
          </Button>
        </nav>
      )}
    </div>
  )
}

// Genera un array con los números de página, insertando 'ellipsis' donde corresponde.
function buildPageNumbers(current: number, total: number): (number | 'ellipsis')[] {
  if (total <= 7) {
    return Array.from({ length: total }, (_, i) => i)
  }

  const pages: (number | 'ellipsis')[] = [0]

  if (current > 2) pages.push('ellipsis')

  const start = Math.max(1, current - 1)
  const end = Math.min(total - 2, current + 1)
  for (let i = start; i <= end; i++) pages.push(i)

  if (current < total - 3) pages.push('ellipsis')

  pages.push(total - 1)
  return pages
}

ProductsGrid.displayName = 'ProductsGrid'

export default ProductsGrid
