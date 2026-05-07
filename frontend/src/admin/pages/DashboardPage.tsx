import { ShoppingBag, DollarSign, TrendingUp, BarChart3 } from 'lucide-react'
import { Skeleton } from '@/components/ui/skeleton'
import {
  Table,
  TableHeader,
  TableBody,
  TableRow,
  TableHead,
  TableCell,
} from '@/components/ui/table'
import { useAuthStore } from '@/auth/store/auth.store'
import { useDashboard } from '@/admin/hooks/useDashboard'
import { useRecentSales } from '@/admin/hooks/useRecentSales'
import { cn, currencyFormatter, formatDate } from '@/lib/utils'
import { SALE_STATUS_LABELS, SALE_STATUS_COLORS } from '@/constants/sale-status'

function StatCardSkeleton() {
  return <Skeleton className="h-32 rounded-xl" />
}

export default function DashboardPage() {
  const user = useAuthStore((s) => s.user)
  const role = user?.role ?? 'CAJERO'
  const isAdmin = role === 'ADMIN'

  const { data: stats, isLoading: statsLoading } = useDashboard()
  const { data: salesPage, isLoading: salesLoading } = useRecentSales(role)

  const recentSales = salesPage?.content ?? []

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">Panel de control</h1>

      {/* Stat Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-6 mt-6">
        {statsLoading ? (
          <>
            <StatCardSkeleton />
            <StatCardSkeleton />
            {isAdmin && (
              <>
                <StatCardSkeleton />
                <StatCardSkeleton />
              </>
            )}
          </>
        ) : (
          <>
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-600">Ventas hoy</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {stats?.todaySalesCount ?? 0}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-blue-500 text-white">
                  <ShoppingBag size={20} />
                </div>
              </div>
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
              <div className="flex justify-between items-start">
                <div>
                  <p className="text-sm font-medium text-gray-600">Ingresos hoy</p>
                  <p className="text-3xl font-bold text-gray-900 mt-1">
                    {currencyFormatter(stats?.todayRevenue ?? 0)}
                  </p>
                </div>
                <div className="p-3 rounded-lg bg-green-500 text-white">
                  <DollarSign size={20} />
                </div>
              </div>
            </div>

            {isAdmin && (
              <>
                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Ventas totales</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">
                        {stats?.totalCompletedSales ?? 0}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-purple-500 text-white">
                      <TrendingUp size={20} />
                    </div>
                  </div>
                </div>

                <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm hover:shadow-md transition-shadow">
                  <div className="flex justify-between items-start">
                    <div>
                      <p className="text-sm font-medium text-gray-600">Ingresos totales</p>
                      <p className="text-3xl font-bold text-gray-900 mt-1">
                        {currencyFormatter(stats?.totalRevenue ?? 0)}
                      </p>
                    </div>
                    <div className="p-3 rounded-lg bg-orange-500 text-white">
                      <BarChart3 size={20} />
                    </div>
                  </div>
                </div>
              </>
            )}
          </>
        )}
      </div>

      {/* Bottom Grid */}
      <div className={`grid gap-6 mt-6 ${isAdmin ? 'lg:grid-cols-2' : 'grid-cols-1'}`}>
        {/* Top Productos — solo ADMIN */}
        {isAdmin && (
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-4">Top productos</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Unidades</TableHead>
                  <TableHead>Ingresos</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {statsLoading ? (
                  Array.from({ length: 5 }).map((_, i) => (
                    <TableRow key={i}>
                      <TableCell colSpan={4}>
                        <Skeleton className="h-5 w-full" />
                      </TableCell>
                    </TableRow>
                  ))
                ) : stats?.topProducts.length ? (
                  stats.topProducts.slice(0, 5).map((product) => (
                    <TableRow key={product.sku}>
                      <TableCell className="font-medium text-gray-900">
                        {product.productName}
                      </TableCell>
                      <TableCell className="text-gray-500">{product.sku}</TableCell>
                      <TableCell>{product.unitsSold}</TableCell>
                      <TableCell>{currencyFormatter(product.revenue)}</TableCell>
                    </TableRow>
                  ))
                ) : (
                  <TableRow>
                    <TableCell colSpan={4} className="text-center text-gray-400 py-8">
                      Sin datos
                    </TableCell>
                  </TableRow>
                )}
              </TableBody>
            </Table>
          </div>
        )}

        {/* Últimas Ventas */}
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
          <h2 className="text-lg font-semibold text-gray-900 mb-4">Últimas ventas</h2>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>ID</TableHead>
                <TableHead>Total</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead>Fecha</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {salesLoading ? (
                Array.from({ length: 5 }).map((_, i) => (
                  <TableRow key={i}>
                    <TableCell colSpan={4}>
                      <Skeleton className="h-5 w-full" />
                    </TableCell>
                  </TableRow>
                ))
              ) : recentSales.length ? (
                recentSales.map((sale) => (
                  <TableRow key={sale.id}>
                    <TableCell className="font-mono text-gray-500">
                      {sale.id.slice(0, 8)}
                    </TableCell>
                    <TableCell className="font-medium">
                      {currencyFormatter(sale.totalAmount)}
                    </TableCell>
                    <TableCell>
                      <span className={cn(SALE_STATUS_COLORS[sale.status], 'rounded-full px-2 py-0.5 text-xs')}>
                        {SALE_STATUS_LABELS[sale.status]}
                      </span>
                    </TableCell>
                    <TableCell className="text-gray-500">
                      {formatDate(sale.createdAt)}
                    </TableCell>
                  </TableRow>
                ))
              ) : (
                <TableRow>
                  <TableCell colSpan={4} className="text-center text-gray-400 py-8">
                    Sin ventas recientes
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </div>
      </div>
    </div>
  )
}
