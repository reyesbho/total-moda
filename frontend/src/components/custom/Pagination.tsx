import { ChevronLeft, ChevronRight } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PaginationProps {
  /** Página actual, base 0 (como la devuelve el backend). */
  page: number
  totalPages: number
  totalElements?: number
  /** Nombre en plural de lo que se lista, para el resumen ("128 ventas"). */
  itemLabel?: string
  onPageChange: (page: number) => void
  className?: string
}

/** Paginación del panel: resumen a la izquierda y anterior/siguiente a la derecha. */
export function Pagination({ page, totalPages, totalElements, itemLabel, onPageChange, className }: PaginationProps) {
  if (totalPages <= 1) return null

  return (
    <nav
      className={cn('flex items-center justify-between gap-4 border-t px-4 py-3 text-[13px] text-muted-foreground', className)}
      aria-label="Paginación"
    >
      <p>
        Página <span className="font-medium text-foreground tabular-nums">{page + 1}</span> de{' '}
        <span className="tabular-nums">{totalPages}</span>
        {totalElements != null && itemLabel && (
          <span className="hidden sm:inline">
            {' '}
            · <span className="tabular-nums">{totalElements}</span> {itemLabel}
          </span>
        )}
      </p>
      <div className="flex gap-2">
        <Button variant="outline" size="sm" disabled={page === 0} onClick={() => onPageChange(page - 1)}>
          <ChevronLeft />
          <span className="sr-only sm:not-sr-only">Anterior</span>
        </Button>
        <Button
          variant="outline"
          size="sm"
          disabled={page >= totalPages - 1}
          onClick={() => onPageChange(page + 1)}
        >
          <span className="sr-only sm:not-sr-only">Siguiente</span>
          <ChevronRight />
        </Button>
      </div>
    </nav>
  )
}
