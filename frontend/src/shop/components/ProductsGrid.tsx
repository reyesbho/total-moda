import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import ProductCard from '@/shop/components/ProductCard'
import type { ProductSummary } from '@/interfaces'

interface ProductsGridProps {
  products: ProductSummary[]
  totalElements: number
  currentPage: number
  totalPages: number
  isLoading?: boolean
  showPagination?: boolean
  onPageChange?: (page: number) => void
}

function SkeletonCard() {
  return (
    <div className="space-y-3">
      <Skeleton className="aspect-square rounded-lg" />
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
}) => {
  if (isLoading) {
    return (
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {Array.from({ length: 6 }).map((_, i) => (
          <SkeletonCard key={i} />
        ))}
      </div>
    )
  }
  console.log(totalElements)
  if (!isLoading && totalElements === 0) {
    return (
      <div className="py-16 text-center text-muted-foreground">
        No se encontraron productos
      </div>
    )
  }

  const pageNumbers = buildPageNumbers(currentPage, totalPages)

  return (
    <div className="space-y-8">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">
        {products.map((product) => (
          <ProductCard key={product.id} product={product} />
        ))}
      </div>

      {showPagination && totalPages > 1 && onPageChange && (
        <nav
          className="flex items-center justify-center gap-1"
          aria-label="Paginación de productos"
        >
          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage - 1)}
            disabled={currentPage === 0}
            aria-label="Página anterior"
          >
            <ChevronLeft className="h-4 w-4" />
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
                size="sm"
                className="w-9"
                onClick={() => onPageChange(entry as number)}
                aria-current={entry === currentPage ? 'page' : undefined}
              >
                {(entry as number) + 1}
              </Button>
            )
          )}

          <Button
            variant="outline"
            size="sm"
            onClick={() => onPageChange(currentPage + 1)}
            disabled={currentPage >= totalPages - 1}
            aria-label="Página siguiente"
          >
            <ChevronRight className="h-4 w-4" />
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
