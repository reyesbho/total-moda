import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { ArrowLeft, Loader2, ShoppingCart } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import { useSale } from '@/admin/hooks/useSale'
import { useReturnSale } from '@/admin/hooks/useSaleMutations'
import { useCustomerDetail } from '@/admin/hooks/useCustomerDetail'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter, formatDate } from '@/lib/utils'
import { SALE_STATUS_LABELS, SALE_STATUS_COLORS, PAYMENT_LABELS } from '@/constants/sale-status'

export default function SaleDetailPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const { user } = useAuthStore()
  const role = user?.role ?? 'CAJERO'

  const [confirmReturn, setConfirmReturn] = useState(false)

  const { data: sale, isLoading, isError } = useSale(id ?? null)
  const returnSale = useReturnSale(id ?? '')
  const { data: customer } = useCustomerDetail(sale?.customerId ?? null)

  if (isLoading) {
    return (
      <div className="space-y-6">
        <Skeleton className="h-10 w-64" />
        <div className="grid lg:grid-cols-3 gap-6">
          <div className="lg:col-span-2 space-y-4">
            <Skeleton className="h-48 w-full" />
            <Skeleton className="h-64 w-full" />
          </div>
          <Skeleton className="h-48 w-full" />
        </div>
      </div>
    )
  }

  if (isError || !sale) {
    return (
      <div className="flex flex-col items-center justify-center py-24 gap-4">
        <p className="text-muted-foreground">Venta no encontrada</p>
        <Button variant="outline" onClick={() => navigate(-1)}>
          Volver
        </Button>
      </div>
    )
  }

  return (
    <div>
      <div className="flex items-center gap-3">
        <Button variant="ghost" size="icon" onClick={() => navigate(-1)}>
          <ArrowLeft className="h-4 w-4" />
        </Button>
        <div>
          <div className="flex items-center gap-3">
            <h1 className="text-2xl font-semibold text-gray-900">
              Venta #{sale.id.slice(0, 8)}
            </h1>
            <Badge className={cn('text-xs border-0', SALE_STATUS_COLORS[sale.status])}>
              {SALE_STATUS_LABELS[sale.status]}
            </Badge>
          </div>
          <p className="text-sm text-muted-foreground">
            Creada el {formatDate(sale.createdAt)}
          </p>
        </div>
      </div>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 space-y-4">
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Información</h2>
            <div className="grid grid-cols-2 gap-4 text-sm">
              <div>
                <p className="text-gray-500">Método de pago</p>
                <p className="font-medium mt-0.5">
                  {PAYMENT_LABELS[sale.paymentMethod] ?? sale.paymentMethod}
                </p>
              </div>
              <div>
                <p className="text-gray-500">Estado</p>
                <Badge className={cn('text-xs mt-0.5 border-0', SALE_STATUS_COLORS[sale.status])}>
                  {SALE_STATUS_LABELS[sale.status]}
                </Badge>
              </div>
              <div>
                <p className="text-gray-500">Cajero</p>
                <p className="font-mono text-xs mt-0.5">{sale.cashierId.slice(0, 8)}</p>
              </div>
              <div>
                <p className="text-gray-500">Completada</p>
                <p className="font-medium mt-0.5">
                  {formatDate(sale.completedAt)}
                </p>
              </div>
              {sale.customerId && (
                <div>
                  <p className="text-gray-500">Cliente</p>
                  <p className="font-medium mt-0.5">
                    {customer?.fullName ?? sale.customerId.slice(0, 8)}
                  </p>
                </div>
              )}
              {sale.creditAmount != null && (
                <div>
                  <p className="text-gray-500">Monto a crédito</p>
                  <p className="font-medium mt-0.5">
                    {currencyFormatter(sale.creditAmount)}
                  </p>
                </div>
              )}
              {sale.refundAmount != null && (
                <div>
                  <p className="text-gray-500">Monto reembolsado</p>
                  <p className="font-medium mt-0.5">
                    {currencyFormatter(sale.refundAmount)}
                  </p>
                </div>
              )}
            </div>
            {sale.notes && (
              <div className="mt-4 border-t pt-4 text-sm">
                <span className="text-gray-500">Notas: </span>
                <span>{sale.notes}</span>
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Ítems</h2>
            <Table>
              <TableHeader>
                <TableRow>
                  <TableHead>Producto</TableHead>
                  <TableHead>Talla</TableHead>
                  <TableHead>Color</TableHead>
                  <TableHead>SKU</TableHead>
                  <TableHead>Precio unit.</TableHead>
                  <TableHead>Cant.</TableHead>
                  <TableHead>Subtotal</TableHead>
                </TableRow>
              </TableHeader>
              <TableBody>
                {sale.items.map((item) => (
                  <TableRow key={item.id}>
                    <TableCell className="font-medium">{item.productName}</TableCell>
                    <TableCell>{item.size}</TableCell>
                    <TableCell>{item.color}</TableCell>
                    <TableCell className="font-mono text-xs text-gray-500">
                      {item.sku}
                    </TableCell>
                    <TableCell>
                      {item.discountName ? (
                        <div className="flex flex-col gap-0.5">
                          <span className="line-through text-gray-400 text-xs">
                            {currencyFormatter(item.originalPrice)}
                          </span>
                          <span className="text-green-600 font-medium">
                            {currencyFormatter(item.unitPrice)}
                          </span>
                          <Badge className="text-xs bg-green-100 text-green-800 border-0 w-fit">
                            {item.discountName}
                          </Badge>
                        </div>
                      ) : (
                        currencyFormatter(item.unitPrice)
                      )}
                    </TableCell>
                    <TableCell>{item.quantity}</TableCell>
                    <TableCell>{currencyFormatter(item.subtotal)}</TableCell>
                  </TableRow>
                ))}
              </TableBody>
            </Table>
            <div className="flex justify-end mt-4">
              <span className="text-xl font-bold text-gray-900">
                Total: {currencyFormatter(sale.totalAmount)}
              </span>
            </div>
          </div>
        </div>

        <div>
          <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
            <h2 className="text-lg font-semibold mb-4">Acciones</h2>

            {sale.status === 'DRAFT' && (
              <Button
                className="w-full"
                onClick={() => navigate(`/admin/sales/new?saleId=${sale.id}`)}
              >
                <ShoppingCart className="mr-2 h-4 w-4" />
                Continuar en POS
              </Button>
            )}

            {sale.status === 'COMPLETED' && role === 'ADMIN' && (
              <Button
                variant="outline"
                className="w-full"
                disabled={returnSale.isPending}
                onClick={() => setConfirmReturn(true)}
              >
                {returnSale.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Registrar devolución
              </Button>
            )}

            {(sale.status === 'CANCELLED' || sale.status === 'RETURNED') && (
              <p className="text-sm text-muted-foreground text-center">
                Esta venta no tiene acciones disponibles.
              </p>
            )}
          </div>
        </div>
      </div>

      <ConfirmDialog
        open={confirmReturn}
        title="¿Registrar devolución?"
        description="Se restituirá el stock y la venta quedará marcada como devuelta."
        confirmLabel="Registrar devolución"
        variant="destructive"
        onConfirm={() => {
          setConfirmReturn(false)
          returnSale.mutate()
        }}
        onCancel={() => setConfirmReturn(false)}
      />
    </div>
  )
}
