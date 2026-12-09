import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { SlidersHorizontal } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Skeleton } from '@/components/ui/skeleton'
import { useAuthStore } from '@/auth/store/auth.store'
import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@/components/ui/table'
import {
  Dialog,
  DialogContent,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { cn, formatDate } from '@/lib/utils'
import { useStocks, useVariant, useAdjustStock } from '@/admin/hooks/useInventory'
import type { StockItem } from '@/admin/actions/inventory/getStocks.action'
import type { VariantDetail } from '@/admin/actions/inventory/getVariant.action'

interface AdjustFormValues {
  quantity: number
  notes: string
}

interface AdjustDialogProps {
  item: StockItem
  variant: VariantDetail
  onClose: () => void
}

function AdjustDialog({ item, variant, onClose }: AdjustDialogProps) {
  const adjustMutation = useAdjustStock()

  const {
    register,
    handleSubmit,
    formState: { errors },
  } = useForm<AdjustFormValues>({
    defaultValues: { quantity: item.quantity, notes: '' },
  })

  function onSubmit(values: AdjustFormValues) {
    adjustMutation.mutate(
      {
        variantId: item.variantId,
        quantity: Number(values.quantity),
        notes: values.notes || undefined,
      },
      { onSuccess: onClose }
    )
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onClose() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>Ajustar stock</DialogTitle>
        </DialogHeader>
        <p className="text-sm text-muted-foreground -mt-1">
          {variant.productName} — {variant.size} / {variant.color}
        </p>

        <form onSubmit={handleSubmit(onSubmit)} className="flex flex-col gap-4 mt-2">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inv-quantity">Cantidad nueva</Label>
            <Input
              id="inv-quantity"
              type="number"
              min={0}
              {...register('quantity', {
                required: 'La cantidad es requerida',
                min: { value: 0, message: 'La cantidad mínima es 0' },
                valueAsNumber: true,
              })}
              aria-invalid={!!errors.quantity}
            />
            {errors.quantity && (
              <p className="text-xs text-destructive">{errors.quantity.message}</p>
            )}
          </div>

          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inv-notes">Notas</Label>
            <Input
              id="inv-notes"
              placeholder="Motivo del ajuste (opcional)"
              {...register('notes')}
            />
          </div>

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button type="submit" disabled={adjustMutation.isPending}>
              {adjustMutation.isPending ? 'Aplicando...' : 'Aplicar ajuste'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

function StockBadge({ quantity }: { quantity: number }) {
  if (quantity === 0) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
          'bg-red-100 text-red-800'
        )}
      >
        Sin stock
      </span>
    )
  }
  if (quantity <= 5) {
    return (
      <span
        className={cn(
          'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
          'bg-yellow-100 text-yellow-800'
        )}
      >
        Bajo stock
      </span>
    )
  }
  return (
    <span
      className={cn(
        'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium',
        'bg-green-100 text-green-800'
      )}
    >
      En stock
    </span>
  )
}

interface StockRowProps {
  item: StockItem
  /** Ausente en modo consulta (cajero): no se muestra el botón de ajuste */
  onAdjust?: (item: StockItem, variant: VariantDetail) => void
}

function StockRow({ item, onAdjust }: StockRowProps) {
  const { data: variant, isLoading } = useVariant(item.variantId)

  const skeletonCell = <Skeleton className="h-4 w-24" />

  return (
    <TableRow>
      <TableCell className="font-mono text-xs text-gray-500">
        {isLoading ? skeletonCell : variant?.sku}
      </TableCell>
      <TableCell className="font-medium">
        {isLoading ? skeletonCell : variant?.productName}
      </TableCell>
      <TableCell>
        {isLoading ? skeletonCell : variant?.size}
      </TableCell>
      <TableCell>
        {isLoading ? skeletonCell : variant?.color}
      </TableCell>
      <TableCell>
        <div className="flex items-center gap-2">
          <span className="text-sm font-semibold">{item.quantity}</span>
          <StockBadge quantity={item.quantity} />
        </div>
      </TableCell>
      <TableCell>
        {formatDate(item.updatedAt)}
      </TableCell>
      {onAdjust && (
        <TableCell>
          <Button
            variant="ghost"
            size="icon"
            disabled={isLoading || !variant}
            onClick={() => { if (variant) onAdjust(item, variant) }}
            aria-label={variant ? `Ajustar stock de ${variant.productName}` : 'Cargando...'}
          >
            <SlidersHorizontal className="h-4 w-4" />
          </Button>
        </TableCell>
      )}
    </TableRow>
  )
}

interface AdjustTarget {
  item: StockItem
  variant: VariantDetail
}

const PAGE_SIZE = 20

export default function InventoryPage() {
  const [page, setPage] = useState(0)
  const [adjustTarget, setAdjustTarget] = useState<AdjustTarget | null>(null)
  // El cajero consulta el stock; solo ADMIN puede ajustarlo (el backend también lo exige)
  const canAdjust = useAuthStore((s) => s.user?.role === 'ADMIN')

  const { data, isLoading } = useStocks({ page, size: PAGE_SIZE })

  function closeDialog() {
    setAdjustTarget(null)
  }

  return (
    <div>
      <div className="flex justify-between items-center">
        <h1 className="text-2xl font-semibold text-gray-900">Inventario</h1>
        {!canAdjust && (
          <span className="rounded-full bg-muted px-3 py-1 text-xs text-muted-foreground">Solo consulta</span>
        )}
      </div>

      {data && (
        <div className="mt-4 flex justify-end">
          <span className="text-sm text-muted-foreground">
            {data.totalElements}{' '}
            {data.totalElements === 1 ? 'variante encontrada' : 'variantes encontradas'}
          </span>
        </div>
      )}

      <div className="bg-white rounded-xl border border-gray-200 shadow-sm mt-6 overflow-hidden">
        {isLoading ? (
          <div className="p-6 space-y-3">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : !data || data.content.length === 0 ? (
          <div className="py-12 text-center text-muted-foreground">
            No hay productos en inventario
          </div>
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>SKU</TableHead>
                <TableHead>Producto</TableHead>
                <TableHead>Talla</TableHead>
                <TableHead>Color</TableHead>
                <TableHead>Stock actual</TableHead>
                <TableHead>Ultima actualizacion</TableHead>
                {canAdjust && <TableHead className="w-10" />}
              </TableRow>
            </TableHeader>
            <TableBody>
              {data.content.map((item) => (
                <StockRow
                  key={item.id}
                  item={item}
                  onAdjust={
                    canAdjust
                      ? (stockItem, variant) => setAdjustTarget({ item: stockItem, variant })
                      : undefined
                  }
                />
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
            Pagina {data.number + 1} de {data.totalPages}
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

      {canAdjust && adjustTarget && (
        <AdjustDialog
          item={adjustTarget.item}
          variant={adjustTarget.variant}
          onClose={closeDialog}
        />
      )}
    </div>
  )
}
