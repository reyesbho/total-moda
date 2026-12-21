import { useEffect, useState } from 'react'
import { useForm } from 'react-hook-form'
import { AlertCircle, Loader2, SearchX, SlidersHorizontal, Warehouse } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Badge } from '@/components/ui/badge'
import { Card } from '@/components/ui/card'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { Pagination } from '@/components/custom/Pagination'
import { SearchInput } from '@/components/custom/SearchInput'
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
  DialogDescription,
} from '@/components/ui/dialog'
import { formatDate } from '@/lib/utils'
import { useStocks, useVariant, useAdjustStock, useInventorySearch } from '@/admin/hooks/useInventory'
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
          <DialogDescription>
            {variant.productName} · talla {variant.size} · {variant.color}. Hay {item.quantity} en stock.
          </DialogDescription>
        </DialogHeader>

        <form onSubmit={handleSubmit(onSubmit)} className="mt-5 flex flex-col gap-4">
          <div className="flex flex-col gap-1.5">
            <Label htmlFor="inv-quantity">Cantidad real en tienda</Label>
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
              <p role="alert" className="text-[13px] text-destructive">{errors.quantity.message}</p>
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
              {adjustMutation.isPending && <Loader2 className="animate-spin" />}
              {adjustMutation.isPending ? 'Aplicando…' : 'Aplicar ajuste'}
            </Button>
          </DialogFooter>
        </form>
      </DialogContent>
    </Dialog>
  )
}

/** Umbral de "bajo stock" que ya usaba la pantalla (no viene del backend). */
const LOW_STOCK_THRESHOLD = 5

function StockBadge({ quantity }: { quantity: number }) {
  if (quantity === 0) return <Badge variant="destructive" dot>Sin stock</Badge>
  if (quantity <= LOW_STOCK_THRESHOLD) return <Badge variant="warning" dot>Bajo stock</Badge>
  return <Badge variant="success" dot>En stock</Badge>
}

interface StockRowProps {
  item: StockItem
  /** Variante ya conocida (resultados de búsqueda): evita volver a consultarla */
  preloadedVariant?: VariantDetail
  /** Ausente en modo consulta (cajero): no se muestra el botón de ajuste */
  onAdjust?: (item: StockItem, variant: VariantDetail) => void
}

function StockRow({ item, preloadedVariant, onAdjust }: StockRowProps) {
  const { data: fetchedVariant, isLoading: isFetching } = useVariant(item.variantId, {
    enabled: !preloadedVariant,
  })
  const variant = preloadedVariant ?? fetchedVariant
  const isLoading = !preloadedVariant && isFetching

  const skeletonCell = <Skeleton className="h-4 w-24" />

  return (
    <TableRow>
      <TableCell>
        {isLoading ? skeletonCell : (
          <>
            <p className="font-medium text-foreground">
              {variant?.productName}
              {variant && !variant.active && (
                <span className="ml-2 text-xs font-normal text-muted-foreground">(inactiva)</span>
              )}
            </p>
            <p className="font-mono text-xs text-muted-foreground">{variant?.sku}</p>
          </>
        )}
      </TableCell>
      <TableCell className="text-muted-foreground">
        {isLoading ? skeletonCell : `${variant?.size ?? ''} · ${variant?.color ?? ''}`}
      </TableCell>
      <TableCell className="text-right text-base font-semibold">{item.quantity}</TableCell>
      <TableCell>
        <StockBadge quantity={item.quantity} />
      </TableCell>
      <TableCell className="hidden text-muted-foreground md:table-cell">
        {item.updatedAt ? formatDate(item.updatedAt) : '—'}
      </TableCell>
      {onAdjust && (
        <TableCell className="text-right">
          <Button
            variant="outline"
            size="sm"
            disabled={isLoading || !variant}
            onClick={() => { if (variant) onAdjust(item, variant) }}
            aria-label={variant ? `Ajustar stock de ${variant.productName} ${variant.size} ${variant.color}` : 'Cargando…'}
          >
            <SlidersHorizontal />
            <span className="hidden sm:inline">Ajustar</span>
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
const SEARCH_DEBOUNCE_MS = 400

export default function InventoryPage() {
  const [page, setPage] = useState(0)
  const [searchPage, setSearchPage] = useState(0)
  const [search, setSearch] = useState('')
  const [query, setQuery] = useState('')
  const [adjustTarget, setAdjustTarget] = useState<AdjustTarget | null>(null)
  // El cajero consulta el stock; solo ADMIN puede ajustarlo (el backend también lo exige)
  const canAdjust = useAuthStore((s) => s.user?.role === 'ADMIN')

  useEffect(() => {
    const timer = setTimeout(() => {
      setQuery(search.trim())
      setSearchPage(0)
    }, SEARCH_DEBOUNCE_MS)
    return () => clearTimeout(timer)
  }, [search])

  const isSearching = query.length > 0
  const listing = useStocks({ page, size: PAGE_SIZE })
  const results = useInventorySearch(query, searchPage, PAGE_SIZE)

  // Lector de código de barras: escribe el código y envía Enter; se busca sin esperar el debounce
  function handleSearchKeyDown(e: React.KeyboardEvent<HTMLInputElement>) {
    if (e.key === 'Enter') {
      setQuery(search.trim())
      setSearchPage(0)
    }
  }

  const rows: { item: StockItem; variant?: VariantDetail }[] = isSearching
    ? results.rows
    : (listing.data?.content ?? []).map((item) => ({ item }))
  const pageInfo = isSearching ? results.page : listing.data
  const isLoading = isSearching ? results.isLoading : listing.isLoading
  const total = pageInfo?.totalElements ?? 0

  function closeDialog() {
    setAdjustTarget(null)
  }

  return (
    <div>
      <PageHeader
        title="Inventario"
        description="Existencias por talla y color. Escanea un código de barras para encontrar una prenda."
        badge={!canAdjust ? <Badge variant="secondary">Solo consulta</Badge> : undefined}
      />

      <Card className="overflow-hidden">
        <div className="flex flex-wrap items-center gap-3 border-b p-3">
          <SearchInput
            placeholder="Producto, SKU o código de barras"
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={handleSearchKeyDown}
            aria-label="Buscar en inventario"
            containerClassName="sm:max-w-sm"
          />
          {pageInfo && (
            <p className="ml-auto text-[13px] text-muted-foreground" aria-live="polite">
              {total} {total === 1 ? 'variante' : 'variantes'}
            </p>
          )}
        </div>

        {isLoading ? (
          <div className="space-y-3 p-4">
            {Array.from({ length: 6 }).map((_, i) => (
              <Skeleton key={i} className="h-10 w-full" />
            ))}
          </div>
        ) : isSearching && results.isError ? (
          <EmptyState
            tone="error"
            icon={AlertCircle}
            title="No se pudo completar la búsqueda"
            description="Revisa tu conexión y vuelve a intentarlo en unos segundos."
          />
        ) : rows.length === 0 ? (
          isSearching ? (
            <EmptyState
              icon={SearchX}
              title={`Sin resultados para “${query}”`}
              description="Prueba con el nombre del producto, el SKU o escanea el código de barras."
              action={<Button variant="outline" size="sm" onClick={() => setSearch('')}>Limpiar búsqueda</Button>}
            />
          ) : (
            <EmptyState
              icon={Warehouse}
              title="Aún no hay existencias registradas"
              description="El inventario aparece aquí al dar de alta las variantes de cada producto."
            />
          )
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Producto</TableHead>
                <TableHead>Talla · color</TableHead>
                <TableHead className="text-right">Stock</TableHead>
                <TableHead>Estado</TableHead>
                <TableHead className="hidden md:table-cell">Actualizado</TableHead>
                {canAdjust && <TableHead className="w-24 text-right"><span className="sr-only">Acciones</span></TableHead>}
              </TableRow>
            </TableHeader>
            <TableBody>
              {rows.map(({ item, variant }) => (
                <StockRow
                  key={item.id}
                  item={item}
                  preloadedVariant={variant}
                  onAdjust={
                    canAdjust
                      ? (stockItem, v) => setAdjustTarget({ item: stockItem, variant: v })
                      : undefined
                  }
                />
              ))}
            </TableBody>
          </Table>
        )}

        {pageInfo && (
          <Pagination
            page={pageInfo.number}
            totalPages={pageInfo.totalPages}
            totalElements={total}
            itemLabel="variantes"
            onPageChange={isSearching ? setSearchPage : setPage}
          />
        )}
      </Card>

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
