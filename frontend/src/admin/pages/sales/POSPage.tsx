import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  Banknote,
  Barcode,
  CreditCard,
  DollarSign,
  FileText,
  Loader2,
  Lock,
  Search,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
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
import {
  useCreateSale,
  useAddSaleItem,
  useRemoveSaleItem,
  useCompleteSale,
  useCancelSale,
} from '@/admin/hooks/useSaleMutations'
import {
  searchVariantsByNameAction,
  searchVariantByBarcodeAction,
} from '@/admin/actions/sales/searchVariants.action'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/api-error'
import { PAYMENT_LABELS, PAYMENT_COLORS } from '@/constants/sale-status'
import type { PaymentMethod, VariantSearchResult } from '@/interfaces'

interface NameSearchState {
  loading: boolean
  results: VariantSearchResult[]
  notFound: boolean
}

interface PendingAdd {
  variantId: string
  label: string
}

const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CARD', 'CHECK']

const PAYMENT_ICONS: Record<PaymentMethod, LucideIcon> = {
  CASH: Banknote,
  CARD: CreditCard,
  CHECK: FileText,
}

export default function POSPage() {
  const { user } = useAuthStore()
  const role = user?.role ?? 'CAJERO'

  const [searchParams] = useSearchParams()
  const resumeSaleId = searchParams.get('saleId')

  const [saleId, setSaleId] = useState<string | null>(resumeSaleId)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [notes, setNotes] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [nameSearch, setNameSearch] = useState<NameSearchState>({
    loading: false,
    results: [],
    notFound: false,
  })

  const [barcodeInput, setBarcodeInput] = useState('')
  const [barcodeLoading, setBarcodeLoading] = useState(false)
  const barcodeInputRef = useRef<HTMLInputElement>(null)

  // Ítem que espera a que exista la venta (draft creado de forma perezosa) antes de poder agregarse
  const [pendingAdd, setPendingAdd] = useState<PendingAdd | null>(null)
  const [busyVariantId, setBusyVariantId] = useState<string | null>(null)

  const [confirmComplete, setConfirmComplete] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const { data: sale } = useSale(saleId)

  const createSale = useCreateSale((id) => setSaleId(id))
  const addItem = useAddSaleItem(saleId ?? '')
  const removeItem = useRemoveSaleItem(saleId ?? '')
  const completeSale = useCompleteSale(saleId ?? '')
  const cancelSale = useCancelSale(saleId ?? '', role)

  const isLocked = !!saleId
  const displayedPaymentMethod = sale?.paymentMethod ?? paymentMethod
  const displayedNotes = sale?.notes ?? notes

  // Mantiene el foco en el input de escaneo para permitir lecturas continuas del lector físico
  useEffect(() => {
    barcodeInputRef.current?.focus()
  }, [])

  // Una vez que el draft existe, agrega el ítem que quedó en espera (creado por el primer escaneo/búsqueda)
  useEffect(() => {
    if (!saleId || !pendingAdd) return
    const { variantId, label } = pendingAdd
    setPendingAdd(null)
    addItem.mutate(
      { variantId, quantity: 1 },
      {
        onSuccess: () => {
          toast.success(`${label} agregado`)
          setBusyVariantId(null)
        },
        onError: () => setBusyVariantId(null),
      }
    )
    // addItem se recrea cada render ligado al saleId actual; en este efecto ya está
    // enlazado al saleId recién creado, por eso no se incluye como dependencia.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [saleId, pendingAdd])

  // Punto único de entrada para agregar un producto: crea el draft de forma perezosa
  // (con el método de pago elegido hasta ese momento) si todavía no existe.
  function queueOrAdd(variantId: string, label: string) {
    setBusyVariantId(variantId)

    if (saleId) {
      addItem.mutate(
        { variantId, quantity: 1 },
        {
          onSuccess: () => {
            toast.success(`${label} agregado`)
            setBusyVariantId(null)
          },
          onError: () => setBusyVariantId(null),
        }
      )
      return
    }

    setPendingAdd({ variantId, label })
    if (!createSale.isPending) {
      createSale.mutate(
        { paymentMethod, notes: notes.trim() || undefined },
        {
          onError: () => {
            setPendingAdd(null)
            setBusyVariantId(null)
          },
        }
      )
    }
  }

  async function handleNameSearch() {
    const name = searchInput.trim()
    if (!name) return
    setNameSearch({ loading: true, results: [], notFound: false })
    try {
      const page = await searchVariantsByNameAction(name)
      setNameSearch({ loading: false, results: page.content, notFound: page.empty })
    } catch {
      setNameSearch({ loading: false, results: [], notFound: true })
    }
  }

  async function handleBarcodeScan() {
    const code = barcodeInput.trim()
    if (!code) return

    setBarcodeLoading(true)
    try {
      const variant = await searchVariantByBarcodeAction(code)
      queueOrAdd(variant.variantId, `${variant.productName} · ${variant.size} · ${variant.color}`)
    } catch (error) {
      toast.error(extractErrorMessage(error))
    } finally {
      setBarcodeLoading(false)
      setBarcodeInput('')
      barcodeInputRef.current?.focus()
    }
  }

  function handleAddVariant(variant: VariantSearchResult) {
    queueOrAdd(variant.id, `${variant.productName} · ${variant.size} · ${variant.color}`)
  }

  const isCreatingDraft = createSale.isPending
  const isScanBusy = barcodeLoading || isCreatingDraft

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">
        {resumeSaleId ? 'Continuar venta' : 'Nueva venta'}
      </h1>
      <p className="text-sm text-gray-500 mt-0.5">
        Escanea o busca un producto para comenzar. La venta se registra con el primer artículo.
      </p>

      {/* Método de pago + notas — visibles desde el inicio, se bloquean en cuanto existe el draft */}
      <section className="mt-6 bg-white rounded-xl border border-gray-200 shadow-sm p-4 sm:p-5">
        <div className="flex flex-col gap-4 sm:flex-row sm:items-start sm:justify-between">
          <div>
            <Label>Método de pago</Label>

            <RadioGroup
              value={displayedPaymentMethod}
              onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
              disabled={isLocked}
              className="mt-2 flex flex-wrap gap-2"
            >
              {PAYMENT_METHODS.map((value) => {
                const Icon = PAYMENT_ICONS[value]
                const selected = displayedPaymentMethod === value
                return (
                  <label
                    key={value}
                    htmlFor={`pm-${value}`}
                    className={cn(
                      'flex items-center gap-2 rounded-lg border px-3.5 py-2.5 text-sm font-medium transition-colors',
                      isLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:border-gray-300',
                      selected
                        ? 'border-primary bg-primary/5 text-gray-900'
                        : 'border-gray-200 bg-white text-gray-600',
                      isLocked && !selected && 'opacity-40'
                    )}
                  >
                    <RadioGroupItem value={value} id={`pm-${value}`} />
                    <Icon className="h-4 w-4 text-gray-500" />
                    {PAYMENT_LABELS[value]}
                  </label>
                )
              })}
            </RadioGroup>

            {isLocked && (
              <p className="mt-2 flex flex-wrap items-center gap-1.5 text-xs text-gray-500">
                <Lock className="h-3 w-3" />
                No se puede cambiar una vez iniciada la venta.
                <button
                  type="button"
                  disabled={cancelSale.isPending}
                  onClick={() => setConfirmCancel(true)}
                  className="font-medium text-gray-700 underline underline-offset-2 hover:text-gray-900 disabled:opacity-50"
                >
                  Cancelar venta para elegir otro
                </button>
              </p>
            )}
          </div>

          <div className="w-full sm:max-w-xs">
            <Label htmlFor="notes">Notas (opcional)</Label>
            <Input
              id="notes"
              className="mt-1.5"
              placeholder="Ej. cliente frecuente"
              value={displayedNotes}
              disabled={isLocked}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>
        </div>
      </section>

      <div className="grid lg:grid-cols-3 gap-6 mt-6">
        <div className="lg:col-span-2 space-y-4">
          {/* Escaneo — la acción principal y de mayor frecuencia; el chip de ícono sólido
              (mismo recurso que los stat cards del Dashboard) le da énfasis sin salirse
              del sistema de tarjetas estándar del portal */}
          <div className="bg-white rounded-xl border border-gray-200 p-5 sm:p-6 shadow-sm">
            <div className="flex items-center gap-2 mb-3">
              <div className="p-1.5 rounded-lg bg-blue-500 text-white">
                <Barcode className="h-4 w-4" />
              </div>
              <h2 className="text-lg font-semibold text-gray-900">Escanear código de barras</h2>
            </div>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Barcode className="absolute left-3.5 top-1/2 -translate-y-1/2 h-5 w-5 text-gray-400" />
                <Input
                  ref={barcodeInputRef}
                  placeholder="Escanea o escribe el código de barras..."
                  className="h-12 pl-11 text-base font-mono tracking-wide"
                  value={barcodeInput}
                  disabled={isScanBusy}
                  onChange={(e) => setBarcodeInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleBarcodeScan()
                  }}
                />
              </div>
              <Button
                variant="outline"
                className="h-12 px-5"
                onClick={() => void handleBarcodeScan()}
                disabled={isScanBusy}
              >
                {isScanBusy ? <Loader2 className="h-4 w-4 animate-spin" /> : 'Agregar'}
              </Button>
            </div>
            <p className="text-xs text-gray-500 mt-2">
              El producto se agrega automáticamente al escanear
              {!saleId ? ' — la venta se inicia con el primer producto.' : '.'}
            </p>
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-3 flex items-center gap-2">
              <Search className="h-4 w-4 text-gray-400" />
              Buscar por nombre
            </h2>

            <div className="flex gap-2">
              <div className="relative flex-1">
                <Search className="absolute left-2.5 top-1/2 -translate-y-1/2 h-4 w-4 text-gray-400" />
                <Input
                  placeholder="Buscar por nombre de producto..."
                  className="pl-9"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleNameSearch()
                  }}
                />
              </div>
              <Button
                variant="outline"
                onClick={() => void handleNameSearch()}
                disabled={nameSearch.loading}
              >
                {nameSearch.loading ? (
                  <Loader2 className="h-4 w-4 animate-spin" />
                ) : (
                  'Buscar'
                )}
              </Button>
            </div>

            {nameSearch.notFound && (
              <p className="text-red-500 text-sm mt-2">No se encontraron variantes</p>
            )}

            {nameSearch.results.length > 0 && (
              <div className="mt-3 space-y-2 max-h-64 overflow-y-auto">
                {nameSearch.results.map((variant) => {
                  const rowBusy = busyVariantId === variant.id
                  return (
                    <div
                      key={variant.id}
                      className="flex items-center justify-between rounded-lg border border-gray-200 p-3 bg-gray-50"
                    >
                      <div className="text-sm">
                        <p className="font-medium">{variant.productName}</p>
                        <p className="text-gray-500">
                          {variant.size} · {variant.color} ·{' '}
                          <span className="font-mono">{variant.sku}</span>
                        </p>
                        <p className="text-gray-700 font-medium mt-0.5 tabular-nums">
                          {currencyFormatter(variant.effectivePrice)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={busyVariantId !== null}
                        onClick={() => handleAddVariant(variant)}
                      >
                        {rowBusy ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          'Agregar'
                        )}
                      </Button>
                    </div>
                  )
                })}
              </div>
            )}
          </div>

          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Ítems de la venta</h2>

            {!sale || sale.items.length === 0 ? (
              <p className="text-muted-foreground text-sm text-center py-8">
                Sin productos. Escanea o busca un producto para agregarlo.
              </p>
            ) : (
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Producto</TableHead>
                    <TableHead>Talla</TableHead>
                    <TableHead>Color</TableHead>
                    <TableHead>SKU</TableHead>
                    <TableHead>Precio unit.</TableHead>
                    <TableHead>Subtotal</TableHead>
                    <TableHead className="w-10" />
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
                      <TableCell className="tabular-nums">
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
                      <TableCell className="tabular-nums">{currencyFormatter(item.subtotal)}</TableCell>
                      <TableCell>
                        <Button
                          variant="ghost"
                          size="icon"
                          className="text-destructive hover:text-destructive"
                          disabled={removeItem.isPending}
                          onClick={() => removeItem.mutate(item.id)}
                        >
                          <X className="h-4 w-4" />
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                </TableBody>
              </Table>
            )}
          </div>
        </div>

        <aside className="lg:sticky lg:top-6 h-fit">
          <div className="bg-white rounded-xl border border-gray-200 p-5 shadow-sm">
            <h2 className="text-lg font-semibold text-gray-900 mb-3">Resumen de venta</h2>

            <TillTotal amount={sale?.totalAmount ?? 0} itemCount={sale?.items.length ?? 0} />

            <div className="mt-4 flex items-center justify-between text-sm">
              <span className="text-gray-500">Método de pago</span>
              <span
                className={cn(
                  PAYMENT_COLORS[displayedPaymentMethod],
                  'inline-flex items-center rounded-full px-2.5 py-0.5 text-xs font-medium'
                )}
              >
                {PAYMENT_LABELS[displayedPaymentMethod]}
              </span>
            </div>

            <Separator className="my-4" />

            <Button
              className="w-full h-11"
              disabled={!sale || sale.items.length === 0 || completeSale.isPending}
              onClick={() => setConfirmComplete(true)}
            >
              {completeSale.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Completar venta
            </Button>

            <Button
              className="w-full mt-2 text-destructive"
              variant="outline"
              disabled={!saleId || cancelSale.isPending}
              onClick={() => setConfirmCancel(true)}
            >
              {cancelSale.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
              Cancelar venta
            </Button>
          </div>
        </aside>
      </div>

      <ConfirmDialog
        open={confirmComplete}
        title="¿Completar venta?"
        description="Se descontará el stock y la venta quedará registrada."
        confirmLabel="Completar"
        variant="default"
        onConfirm={() => {
          setConfirmComplete(false)
          completeSale.mutate()
        }}
        onCancel={() => setConfirmComplete(false)}
      />

      <ConfirmDialog
        open={confirmCancel}
        title="¿Cancelar venta?"
        description="La venta en borrador será cancelada."
        confirmLabel="Cancelar venta"
        variant="destructive"
        onConfirm={() => {
          setConfirmCancel(false)
          cancelSale.mutate()
        }}
        onCancel={() => setConfirmCancel(false)}
      />
    </div>
  )
}

// Total a cobrar — mismo patrón que los stat cards del Dashboard: número grande en
// text-3xl font-bold text-gray-900 con un chip de ícono sólido como acento puntual.
function TillTotal({ amount, itemCount }: { amount: number; itemCount: number }) {
  return (
    <div className="flex items-start justify-between">
      <div>
        <p className="text-sm font-medium text-gray-600">Total a cobrar</p>
        <p className="text-3xl font-bold text-gray-900 mt-1 tabular-nums">
          {currencyFormatter(amount)}
        </p>
        <p className="text-xs text-gray-500 mt-1">
          {itemCount} {itemCount === 1 ? 'artículo' : 'artículos'}
        </p>
      </div>
      <div className="p-3 rounded-lg bg-green-500 text-white">
        <DollarSign size={20} />
      </div>
    </div>
  )
}
