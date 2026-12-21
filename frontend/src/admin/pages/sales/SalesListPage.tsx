import { useState } from 'react'
import { Link, useLocation, useNavigate } from 'react-router-dom'
import { Eye, Pencil, Plus, Receipt } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { Label } from '@/components/ui/label'
import { Select, SelectItem } from '@/components/ui/select'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { Pagination } from '@/components/custom/Pagination'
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
import { currencyFormatter, formatDate } from '@/lib/utils'
import {
  SALE_STATUS_LABELS,
  SALE_STATUS_VARIANT,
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
      <PageHeader
        title={title}
        description={isAdmin && !isMyView ? 'Ventas de todos los cajeros.' : 'Ventas que registraste. Los borradores se pueden continuar.'}
        actions={
          <Button asChild>
            <Link to="/admin/sales/new">
              <Plus />
              Nueva venta
            </Link>
          </Button>
        }
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          {isAdmin && !isMyView && (
            <div className="flex items-center gap-2">
              <Label htmlFor="sale-status" className="text-muted-foreground">Estado</Label>
              <Select id="sale-status" value={statusFilter} onChange={handleStatusChange} containerClassName="w-44">
                {SALE_STATUS_FILTER_OPTIONS.map((opt) => (
                  <SelectItem key={opt.value} value={opt.value}>
                    {opt.label}
                  </SelectItem>
                ))}
              </Select>
            </div>
          )}

          {data && (
            <p className="ml-auto text-[13px] text-muted-foreground" aria-live="polite">
              {data.totalElements} {data.totalElements === 1 ? 'venta' : 'ventas'}
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !data || data.content.length === 0 ? (
          statusFilter ? (
            <EmptyState
              icon={Receipt}
              title={`No hay ventas con estado “${SALE_STATUS_LABELS[statusFilter]}”`}
              action={<Button variant="outline" size="sm" onClick={() => { setStatusFilter(''); setPage(0) }}>Ver todas</Button>}
            />
          ) : (
            <EmptyState
              icon={Receipt}
              title="Todavía no hay ventas"
              description="Las ventas aparecen aquí desde que se agrega el primer artículo."
              action={
                <Button size="sm" asChild>
                  <Link to="/admin/sales/new">Registrar una venta</Link>
                </Button>
              }
            />
          )
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                {isAdmin && !isMyView && <TableHead className="hidden lg:table-cell">Cajero</TableHead>}
                <TableHead className="hidden sm:table-cell">Método</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden md:table-cell">Fecha</TableHead>
                <TableHead className="text-right">Total</TableHead>
                <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((sale) => (
                <TableRow key={sale.id}>
                  <TableCell>
                    <Link
                      to={`/admin/sales/${sale.id}`}
                      className="rounded-sm font-mono text-[13px] text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                    >
                      {sale.id.slice(0, 8)}
                    </Link>
                  </TableCell>
                  {isAdmin && !isMyView && (
                    <TableCell className="hidden font-mono text-xs text-muted-foreground lg:table-cell">
                      {sale.cashierId.slice(0, 8)}
                    </TableCell>
                  )}
                  <TableCell className="hidden text-muted-foreground sm:table-cell">
                    {PAYMENT_LABELS[sale.paymentMethod] ?? sale.paymentMethod}
                  </TableCell>
                  <TableCell>
                    <Badge variant={SALE_STATUS_VARIANT[sale.status]} dot>
                      {SALE_STATUS_LABELS[sale.status]}
                    </Badge>
                  </TableCell>
                  <TableCell className="hidden text-muted-foreground md:table-cell">{formatDate(sale.createdAt)}</TableCell>
                  <TableCell className="text-right font-medium">{currencyFormatter(sale.totalAmount)}</TableCell>
                  <TableCell>
                    <div className="flex justify-end gap-1">
                      {sale.status === 'DRAFT' && (
                        <Button
                          variant="ghost"
                          size="icon-sm"
                          className="text-muted-foreground"
                          title="Continuar venta"
                          aria-label={`Continuar venta ${sale.id.slice(0, 8)}`}
                          onClick={() => navigate(`/admin/sales/new?saleId=${sale.id}`)}
                        >
                          <Pencil />
                        </Button>
                      )}
                      <Button
                        variant="ghost"
                        size="icon-sm"
                        className="text-muted-foreground"
                        title="Ver detalle"
                        aria-label={`Ver detalle de la venta ${sale.id.slice(0, 8)}`}
                        onClick={() => navigate(`/admin/sales/${sale.id}`)}
                      >
                        <Eye />
                      </Button>
                    </div>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}

        {data && (
          <Pagination
            page={data.number}
            totalPages={data.totalPages}
            totalElements={data.totalElements}
            itemLabel="ventas"
            onPageChange={setPage}
          />
        )}
      </Card>
    </div>
  )
}
