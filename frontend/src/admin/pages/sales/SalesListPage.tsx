import { useState } from 'react'
import { useLocation, useNavigate } from 'react-router-dom'
import { Eye, Pencil } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { useSales } from '@/admin/hooks/useSales'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter, formatDate } from '@/lib/utils'
import {
  SALE_STATUS_LABELS,
  SALE_STATUS_COLORS,
  PAYMENT_LABELS,
  SALE_STATUS_FILTER_OPTIONS,
} from '@/constants/sale-status'
import type { SaleStatus } from '@/interfaces'

export default function SalesListPage() {
  const navigate = useNavigate()
  const { pathname } = useLocation()
  const { user } = useAuthStore()

  const isMyView = pathname.endsWith('/my')
  const role = user?.role ?? 'CAJERO'
  const isAdmin = role === 'ADMIN'

  const [statusFilter, setStatusFilter] = useState<SaleStatus | ''>('')
  const [page, setPage] = useState(0)

  const { data, isLoading } = useSales({
    role,
    status: statusFilter || undefined,
    page,
    size: 20,
  })

  const title = isAdmin && !isMyView ? 'Todas las ventas' : 'Mis ventas'

  function handleStatusChange(e: React.ChangeEvent<HTMLSelectElement>) {
    setStatusFilter(e.target.value as SaleStatus | '')
    setPage(0)
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">{title}</h1>
      </div>

      <div className="mt-4 flex gap-3 flex-wrap items-center">
        {isAdmin && !isMyView && (
          <select
            value={statusFilter}
            onChange={handleStatusChange}
            className="rounded-md border border-input bg-background px-3 py-2 text-sm focus:outline-none focus:ring-2 focus:ring-ring"
          >
            {SALE_STATUS_FILTER_OPTIONS.map((opt) => (
              <option key={opt.value} value={opt.value}>
                {opt.label}
              </option>
            ))}
          </select>
        )}

        {data && (
          <span className="ml-auto text-sm text-muted-foreground">
            {data.totalElements} {data.totalElements === 1 ? 'venta encontrada' : 'ventas encontradas'}
          </span>
        )}
      </div>

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mt-6 overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !data || data.content.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">No hay ventas</div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                {isAdmin && !isMyView && <TableHead>Cajero</TableHead>}
                <TableHead>Método</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="w-20" />
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell className="font-mono text-xs text-gray-500">
                    {sale.id.slice(0, 8)}
                  </TableCell>
                  {isAdmin && !isMyView && (
                    <TableCell className="font-mono text-xs text-gray-500">
                      {sale.cashierId.slice(0, 8)}
                    </TableCell>
                  )}
                  <TableCell>{PAYMENT_LABELS[sale.paymentMethod] ?? sale.paymentMethod}</TableCell>
                  <TableCell>{currencyFormatter(sale.totalAmount)}</TableCell>
                  <TableCell>
                    <span
                      className={cn(
                        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
                        SALE_STATUS_COLORS[sale.status]
                      )}
                    >
                      {SALE_STATUS_LABELS[sale.status]}
                    </span>
                  </TableCell>
                  <TableCell>
                    {formatDate(sale.createdAt)}
                  </TableCell>
                  <TableCell>
                    <div className="flex gap-1">
                      {sale.status === 'DRAFT' && (
                        <Button
                          variant="ghost"
                          size="icon"
                          title="Continuar venta en POS"
                          onClick={() => navigate(`/admin/sales/new?saleId=${sale.id}`)}
                        >
                          <Pencil className="h-4 w-4" />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon"
                        title="Ver detalle"
                        onClick={() => navigate(`/admin/sales/${sale.id}`)}
                      >
                        <Eye className="h-4 w-4" />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </div>

      {data && data.totalPages > 1 && (
        <div className="mt-4 flex items-center justify-center gap-3">
          <Button
            variant="outline"
            size="sm"
            disabled={data.number === 0}
            onClick={() => setPage((p) => p - 1)}
          >
            Anterior
          </Button>
          <span className="text-sm text-muted-foreground">
            Página {data.number + 1} de {data.totalPages}
          </span>
          <Button
            variant="outline"
            size="sm"
            disabled={data.number >= data.totalPages - 1}
            onClick={() => setPage((p) => p + 1)}
          >
            Siguiente
          </Button>
        </div>
      )}
    </div>
  )
}
