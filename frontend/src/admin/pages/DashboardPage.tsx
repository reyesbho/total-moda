import { Link, useNavigate } from 'react-router-dom'
import { ArrowRight, BarChart3, Package, Receipt, ShoppingBag, TrendingUp, Wallet } from 'lucide-react'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle, CardDescription } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { PageHeader } from '@/components/custom/PageHeader'
import { StatCard } from '@/components/custom/StatCard'
import { EmptyState } from '@/components/custom/EmptyState'
import { useAuthStore } from '@/auth/store/auth.store'
import { useDashboard } from '@/admin/hooks/useDashboard'
import { useRecentSales } from '@/admin/hooks/useRecentSales'
import { currencyFormatter, formatDate } from '@/lib/utils'
import { SALE_STATUS_LABELS, SALE_STATUS_VARIANT } from '@/constants/sale-status'

const todayLabel = () => {
  const label = new Date().toLocaleDateString('es-MX', { weekday: 'long', day: 'numeric', month: 'long' })
  return label.charAt(0).toUpperCase() + label.slice(1)
}

function TableSkeletonRows({ cols, rows = 5 }: { cols: number; rows?: number }) {
  return Array.from({ length: rows }).map((_, i) => (
    <TableRow key={i}>
      <TableCell colSpan={cols}>
        <Skeleton className="h-5 w-full" />
      </TableCell>
    </TableRow>
  ))
}

export default function DashboardPage() {
  const navigate = useNavigate()
  const user = useAuthStore((s) => s.user)
  const role = user?.role ?? 'CAJERO'
  const isAdmin = role === 'ADMIN'
  const firstName = user?.fullName.split(' ')[0]

  const { data: stats, isLoading: statsLoading } = useDashboard()
  const { data: salesPage, isLoading: salesLoading } = useRecentSales(role)

  const recentSales = salesPage?.content ?? []
  const salesListPath = isAdmin ? '/admin/sales' : '/admin/sales/my'

  return (
    <div>
      <PageHeader
        title={firstName ? `Hola, ${firstName}` : 'Panel de control'}
        description={todayLabel()}
      />

      {/* Indicadores */}
      <section aria-label="Resumen" className="grid grid-cols-1 gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <StatCard label="Ventas de hoy" icon={ShoppingBag} loading={statsLoading} value={(stats?.todaySalesCount ?? 0).toLocaleString('es-MX')} />
        <StatCard
          label="Ingresos de hoy"
          icon={Wallet}
          loading={statsLoading}
          value={currencyFormatter(stats?.todayRevenue ?? 0)}
        />
        {isAdmin && (
          <>
            <StatCard
              label="Ventas completadas"
              icon={TrendingUp}
              loading={statsLoading}
              value={(stats?.totalCompletedSales ?? 0).toLocaleString('es-MX')}
              hint="Histórico"
            />
            <StatCard
              label="Ingresos totales"
              icon={BarChart3}
              loading={statsLoading}
              value={currencyFormatter(stats?.totalRevenue ?? 0)}
              hint="Histórico"
            />
          </>
        )}
      </section>

      <div className={`mt-6 grid gap-6 ${isAdmin ? 'xl:grid-cols-2' : ''}`}>
        {/* Últimas ventas */}
        <Card className="overflow-hidden">
          <CardHeader>
            <div>
              <CardTitle>Últimas ventas</CardTitle>
              <CardDescription>{isAdmin ? 'De toda la tienda' : 'Registradas por ti'}</CardDescription>
            </div>
            <Button variant="ghost" size="sm" asChild className="-mr-2">
              <Link to={salesListPath}>
                Ver todas
                <ArrowRight />
              </Link>
            </Button>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Folio</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
                <TableHead className="text-right">Total</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {salesLoading ? (
                <TableSkeletonRows cols={4} />
              ) : recentSales.length ? (
                recentSales.map((sale) => (
                  <TableRow
                    key={sale.id}
                    className="cursor-pointer"
                    onClick={() => navigate(`/admin/sales/${sale.id}`)}
                  >
                    <TableCell>
                      <Link
                        to={`/admin/sales/${sale.id}`}
                        className="font-mono text-[13px] text-foreground hover:underline focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring rounded-sm"
                        onClick={(e) => e.stopPropagation()}
                      >
                        {sale.id.slice(0, 8)}
                      </Link>
                    </TableCell>
                    <TableCell>
                      <Badge variant={SALE_STATUS_VARIANT[sale.status]} dot>
                        {SALE_STATUS_LABELS[sale.status]}
                      </Badge>
                    </TableCell>
                    <TableCell className="text-muted-foreground">{formatDate(sale.createdAt)}</TableCell>
                    <TableCell className="text-right font-medium">{currencyFormatter(sale.totalAmount)}</TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow className="hover:bg-transparent">
                  <TableCell colSpan={4} className="p-0">
                    <EmptyState
                      icon={Receipt}
                      title="Todavía no hay ventas"
                      description="Las ventas aparecerán aquí en cuanto se registren."
                      action={
                        <Button size="sm" asChild>
                          <Link to="/admin/sales/new">Registrar una venta</Link>
                        </Button>
                      }
                    />
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </Card>

        {/* Productos más vendidos — solo ADMIN */}
        {isAdmin && (
          <Card className="overflow-hidden">
            <CardHeader>
              <div>
                <CardTitle>Productos más vendidos</CardTitle>
                <CardDescription>Por unidades vendidas</CardDescription>
              </div>
            </CardHeader>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead className="text-right">Unidades</TableHead>
                  <TableHead className="text-right">Ingresos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {statsLoading ? (
                  <TableSkeletonRows cols={3} />
                ) : stats?.topProducts.length ? (
                  stats.topProducts.slice(0, 5).map((product) => (
                    <TableRow key={product.sku}>
                      <TableCell>
                        <p className="font-medium text-foreground">{product.productName}</p>
                        <p className="font-mono text-xs text-muted-foreground">{product.sku}</p>
                      </TableCell>
                      <TableCell className="text-right">{product.unitsSold}</TableCell>
                      <TableCell className="text-right font-medium">{currencyFormatter(product.revenue)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow className="hover:bg-transparent">
                    <TableCell colSpan={3} className="p-0">
                      <EmptyState
                        icon={Package}
                        title="Sin datos de productos"
                        description="El ranking se calcula con las ventas completadas."
                      />
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </Card>
        )}
      </div>
    </div>
  )
}
