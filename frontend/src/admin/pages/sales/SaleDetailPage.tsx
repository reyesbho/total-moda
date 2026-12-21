import { useState } from 'react'
import { Link, useParams, useNavigate } from 'react-router-dom'
import { Loader2, ReceiptText, ShoppingCart, Undo2 } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Skeleton } from '@/components/ui/skeleton'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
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
import { currencyFormatter, formatDate } from '@/lib/utils'
import { SALE_STATUS_LABELS, SALE_STATUS_VARIANT, PAYMENT_LABELS } from '@/constants/sale-status'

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
      <div className="space-y-6" role="status" aria-label="Cargando venta">
        <Skeleton className="h-10 w-64" />
        <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
          <Skeleton className="h-72 w-full rounded-xl" />
          <Skeleton className="h-56 w-full rounded-xl" />
        </div>
      </div>
    )
  }

  if (isError || !sale) {
    return (
      <EmptyState
        icon={ReceiptText}
        title="No encontramos esta venta"
        description="Puede que el enlace sea incorrecto o que la venta ya no exista."
        className="py-24"
        action={
          <Button variant="outline" onClick={() => navigate(-1)}>
            Volver
          </Button>
        }
      />
    )
  }

  const canContinue = sale.status === 'DRAFT'
  const canReturn = sale.status === 'COMPLETED' && role === 'ADMIN'

  const details: { label: string; value: React.ReactNode }[] = [
    { label: 'Método de pago', value: PAYMENT_LABELS[sale.paymentMethod] ?? sale.paymentMethod },
    { label: 'Completada', value: formatDate(sale.completedAt) },
    { label: 'Cajero', value: <span className="font-mono text-[13px]">{sale.cashierId.slice(0, 8)}</span> },
    ...(sale.customerId
      ? [{
          label: 'Cliente',
          value: (
            <Link to={`/admin/customers/${sale.customerId}`} className="underline decoration-border underline-offset-4 hover:decoration-foreground">
              {customer?.fullName ?? sale.customerId.slice(0, 8)}
            </Link>
          ),
        }]
      : []),
    ...(sale.creditAmount != null ? [{ label: 'Monto a crédito', value: currencyFormatter(sale.creditAmount) }] : []),
    ...(sale.refundAmount != null ? [{ label: 'Monto reembolsado', value: currencyFormatter(sale.refundAmount) }] : []),
  ]

  return (
    <div>
      <PageHeader
        title={<>Venta <span className="font-mono">#{sale.id.slice(0, 8)}</span></>}
        badge={
          <Badge variant={SALE_STATUS_VARIANT[sale.status]} dot>
            {SALE_STATUS_LABELS[sale.status]}
          </Badge>
        }
        description={`Creada el ${formatDate(sale.createdAt)}`}
        onBack={() => navigate(-1)}
        actions={
          <>
            {canContinue && (
              <Button onClick={() => navigate(`/admin/sales/new?saleId=${sale.id}`)}>
                <ShoppingCart />
                Continuar venta
              </Button>
            )}
            {canReturn && (
              <Button variant="outline" disabled={returnSale.isPending} onClick={() => setConfirmReturn(true)}>
                {returnSale.isPending ? <Loader2 className="animate-spin" /> : <Undo2 />}
                Registrar devolución
              </Button>
            )}
          </>
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card className="overflow-hidden">
          <CardHeader>
            <CardTitle>Artículos</CardTitle>
          </CardHeader>
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead className="text-right">Precio unit.</TableHead>
                <TableHead className="text-right">Cant.</TableHead>
                <TableHead className="text-right">Subtotal</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {sale.items.map((item) => (
                <TableRow key={item.id}>
                  <TableCell>
                    <p className="font-medium text-foreground">{item.productName}</p>
                    <p className="text-xs text-muted-foreground">
                      {item.size} · {item.color} · <span className="font-mono">{item.sku}</span>
                    </p>
                  </TableCell>
                  <TableCell className="text-right">
                    {item.discountName ? (
                      <div className="flex flex-col items-end gap-1">
                        <span className="text-xs text-muted-foreground line-through">
                          {currencyFormatter(item.originalPrice)}
                        </span>
                        <span className="font-medium text-brand">{currencyFormatter(item.unitPrice)}</span>
                        <Badge variant="brand">{item.discountName}</Badge>
                      </div>
                    ) : (
                      currencyFormatter(item.unitPrice)
                    )}
                  </TableCell>
                  <TableCell className="text-right">{item.quantity}</TableCell>
                  <TableCell className="text-right font-medium">{currencyFormatter(item.subtotal)}</TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
          <div className="flex items-baseline justify-between border-t bg-canvas px-5 py-4">
            <span className="text-sm font-medium text-muted-foreground">Total</span>
            <span className="text-2xl font-semibold tracking-tight tabular-nums">{currencyFormatter(sale.totalAmount)}</span>
          </div>
        </Card>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Detalles</CardTitle>
            </CardHeader>
            <CardContent>
              <dl className="divide-y text-sm">
                {details.map(({ label, value }) => (
                  <div key={label} className="flex items-center justify-between gap-4 py-2.5 first:pt-0 last:pb-0">
                    <dt className="text-muted-foreground">{label}</dt>
                    <dd className="text-right font-medium text-foreground">{value}</dd>
                  </div>
                ))}
              </dl>
              {sale.notes && (
                <div className="mt-4 rounded-lg bg-canvas p-3 text-sm">
                  <p className="text-xs font-medium text-muted-foreground">Notas</p>
                  <p className="mt-1">{sale.notes}</p>
                </div>
              )}
            </CardContent>
          </Card>

          {!canContinue && !canReturn && (
            <p className="px-1 text-[13px] text-muted-foreground">
              {sale.status === 'COMPLETED'
                ? 'Solo un administrador puede registrar la devolución de esta venta.'
                : 'Esta venta está cerrada y no admite más acciones.'}
            </p>
          )}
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
