import { useEffect, useRef, useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { toast } from 'sonner'
import {
  ArrowLeftRight,
  Banknote,
  Blend,
  CreditCard,
  Loader2,
  Lock,
  Plus,
  ScanBarcode,
  ShoppingBag,
  X,
} from 'lucide-react'
import type { LucideIcon } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Separator } from '@/components/ui/separator'
import { RadioGroup, RadioGroupItem } from '@/components/ui/radio-group'
import { Badge } from '@/components/ui/badge'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from '@/components/ui/dialog'
import { ConfirmDialog } from '@/components/custom/ConfirmDialog'
import { PageHeader } from '@/components/custom/PageHeader'
import { EmptyState } from '@/components/custom/EmptyState'
import { SearchInput } from '@/components/custom/SearchInput'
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
import { getCustomersAction } from '@/admin/actions/customers/getCustomers.action'
import { useCustomerBalance, useCustomerDetail } from '@/admin/hooks/useCustomerDetail'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter } from '@/lib/utils'
import { extractErrorMessage } from '@/lib/api-error'
import { parseCreditAmount } from '@/admin/lib/credit-amount'
import { PAYMENT_LABELS } from '@/constants/sale-status'
import type { Customer, PaymentMethod, Sale, VariantSearchResult } from '@/interfaces'

interface NameSearchState {
  loading: boolean
  results: VariantSearchResult[]
  notFound: boolean
}

interface CustomerSearchState {
  loading: boolean
  results: Customer[]
  notFound: boolean
}

interface PendingAdd {
  variantId: string
  label: string
}

const PAYMENT_METHODS: PaymentMethod[] = ['CASH', 'CARD', 'TRANSFER', 'MIXED']

const PAYMENT_ICONS: Record<PaymentMethod, LucideIcon> = {
  CASH: Banknote,
  CARD: CreditCard,
  TRANSFER: ArrowLeftRight,
  MIXED: Blend,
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

  // Cliente opcional — se fija junto con el método de pago al crear el draft; no hay
  // endpoint para asociarlo después, por eso se bloquea igual que el resto de campos previos.
  const [customerSearchInput, setCustomerSearchInput] = useState('')
  const [customerSearch, setCustomerSearch] = useState<CustomerSearchState>({
    loading: false,
    results: [],
    notFound: false,
  })
  const [selectedCustomer, setSelectedCustomer] = useState<Customer | null>(null)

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

  // Cuando se retoma una venta (saleId en la URL) el cliente ya quedó fijado en el draft
  // pero el estado local `selectedCustomer` está vacío tras recargar la página — se
  // resuelve el nombre consultando el detalle del cliente de la venta.
  const { data: resumedCustomer } = useCustomerDetail(
    isLocked && !selectedCustomer ? sale?.customerId ?? null : null
  )
  const displayedCustomer = selectedCustomer ?? resumedCustomer ?? null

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
        {
          paymentMethod,
          notes: notes.trim() || undefined,
          customerId: selectedCustomer?.id,
        },
        {
          onError: () => {
            setPendingAdd(null)
            setBusyVariantId(null)
          },
        }
      )
    }
  }

  async function handleCustomerSearch() {
    const query = customerSearchInput.trim()
    if (!query) return
    setCustomerSearch({ loading: true, results: [], notFound: false })
    try {
      const page = await getCustomersAction({ search: query, size: 5 })
      setCustomerSearch({ loading: false, results: page.content, notFound: page.empty })
    } catch {
      setCustomerSearch({ loading: false, results: [], notFound: true })
    }
  }

  function handleSelectCustomer(customer: Customer) {
    setSelectedCustomer(customer)
    setCustomerSearchInput('')
    setCustomerSearch({ loading: false, results: [], notFound: false })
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

  const itemCount = sale?.items.length ?? 0

  return (
    <div>
      <PageHeader
        title={resumeSaleId ? 'Continuar venta' : 'Nueva venta'}
        description={
          saleId
            ? 'Venta en curso. Escanea o busca más artículos y complétala cuando el cliente pague.'
            : 'Elige el método de pago y, si aplica, el cliente. La venta se registra con el primer artículo.'
        }
      />

      <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_360px] lg:grid-rows-[auto_1fr]">
        {/* 1 · Datos de la venta — en móvil van primero porque se fijan con el primer artículo */}
        <Card className="lg:col-start-2 lg:row-start-1">
          <CardHeader className="pb-3">
            <div>
              <CardTitle>Datos de la venta</CardTitle>
              {isLocked && (
                <CardDescription className="mt-0.5 flex items-center gap-1.5">
                  <Lock className="size-3" aria-hidden="true" />
                  Fijados al iniciar la venta
                </CardDescription>
              )}
            </div>
          </CardHeader>
          <CardContent className="space-y-5">
            <fieldset>
              <legend className="text-[13px] font-medium">Método de pago</legend>
              <RadioGroup
                value={displayedPaymentMethod}
                onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
                disabled={isLocked}
                className="mt-2 grid grid-cols-2 gap-2"
              >
                {PAYMENT_METHODS.map((value) => {
                  const Icon = PAYMENT_ICONS[value]
                  const selected = displayedPaymentMethod === value
                  return (
                    <label
                      key={value}
                      htmlFor={`pm-${value}`}
                      className={cn(
                        'flex items-center gap-2.5 rounded-lg border px-3 py-2.5 text-sm transition-colors',
                        'has-[:focus-visible]:ring-2 has-[:focus-visible]:ring-ring',
                        isLocked ? 'cursor-not-allowed' : 'cursor-pointer hover:bg-canvas',
                        selected
                          ? 'border-primary bg-canvas font-medium text-foreground shadow-xs'
                          : 'border-border text-muted-foreground',
                        isLocked && !selected && 'opacity-40'
                      )}
                    >
                      <RadioGroupItem value={value} id={`pm-${value}`} className="sr-only" />
                      <Icon className={cn('size-4', selected ? 'text-foreground' : 'text-muted-foreground')} aria-hidden="true" />
                      {PAYMENT_LABELS[value]}
                    </label>
                  )
                })}
              </RadioGroup>
            </fieldset>

            <div>
              <p className="text-[13px] font-medium" id="pos-customer-label">
                Cliente <span className="font-normal text-muted-foreground">(opcional, para venta a crédito)</span>
              </p>

              {displayedCustomer ? (
                <div className="mt-2 flex items-center justify-between gap-3 rounded-lg border bg-canvas p-3">
                  <div className="min-w-0 text-sm">
                    <p className="truncate font-medium text-foreground">{displayedCustomer.fullName}</p>
                    <p className="text-[13px] text-muted-foreground">
                      Saldo {currencyFormatter(displayedCustomer.currentBalance)}
                      {displayedCustomer.documentId ? ` · ${displayedCustomer.documentId}` : ''}
                    </p>
                  </div>
                  {!isLocked && (
                    <Button variant="ghost" size="sm" onClick={() => setSelectedCustomer(null)}>
                      Quitar
                    </Button>
                  )}
                </div>
              ) : isLocked ? (
                <p className="mt-1 text-sm text-muted-foreground">Venta sin cliente asociado.</p>
              ) : (
                <>
                  <div className="mt-2 flex gap-2">
                    <SearchInput
                      placeholder="Nombre o documento"
                      aria-labelledby="pos-customer-label"
                      value={customerSearchInput}
                      onChange={(e) => setCustomerSearchInput(e.target.value)}
                      onKeyDown={(e) => {
                        if (e.key === 'Enter') void handleCustomerSearch()
                      }}
                    />
                    <Button
                      variant="outline"
                      onClick={() => void handleCustomerSearch()}
                      disabled={customerSearch.loading}
                    >
                      {customerSearch.loading ? <Loader2 className="animate-spin" /> : 'Buscar'}
                    </Button>
                  </div>

                  {customerSearch.notFound && (
                    <p className="mt-2 text-[13px] text-muted-foreground" role="status">
                      Ningún cliente coincide. Revisa el nombre o regístralo en Clientes.
                    </p>
                  )}

                  {customerSearch.results.length > 0 && (
                    <ul className="mt-2 max-h-48 divide-y overflow-y-auto rounded-lg border" aria-label="Clientes encontrados">
                      {customerSearch.results.map((customer) => (
                        <li key={customer.id} className="flex items-center justify-between gap-3 p-2.5 pl-3">
                          <div className="min-w-0 text-sm">
                            <p className="truncate font-medium">{customer.fullName}</p>
                            <p className="text-[13px] text-muted-foreground">
                              Saldo {currencyFormatter(customer.currentBalance)}
                              {customer.documentId ? ` · ${customer.documentId}` : ''}
                            </p>
                          </div>
                          <Button size="sm" variant="outline" onClick={() => handleSelectCustomer(customer)}>
                            Elegir
                          </Button>
                        </li>
                      ))}
                    </ul>
                  )}
                </>
              )}
            </div>

            <div className="flex flex-col gap-1.5">
              <Label htmlFor="notes">
                Notas <span className="font-normal text-muted-foreground">(opcional)</span>
              </Label>
              <Input
                id="notes"
                placeholder="Ej. cliente frecuente"
                value={displayedNotes}
                disabled={isLocked}
                onChange={(e) => setNotes(e.target.value)}
              />
            </div>

            {isLocked && (
              <button
                type="button"
                disabled={cancelSale.isPending}
                onClick={() => setConfirmCancel(true)}
                className="text-[13px] font-medium text-muted-foreground underline decoration-border underline-offset-4 hover:text-foreground hover:decoration-foreground disabled:opacity-50"
              >
                ¿Necesitas cambiar estos datos? Cancela la venta y empieza otra.
              </button>
            )}
          </CardContent>
        </Card>

        {/* 2 · Captura de artículos */}
        <div className="min-w-0 space-y-6 lg:col-start-1 lg:row-span-2 lg:row-start-1">
          <Card className="border-foreground/15 shadow-sm">
            <CardContent className="p-5">
              <Label htmlFor="barcode-input" className="text-sm">
                Escanear código de barras
              </Label>
              <div className="mt-2 flex gap-2">
                <div className="relative flex-1">
                  <ScanBarcode
                    className="pointer-events-none absolute left-3.5 top-1/2 size-5 -translate-y-1/2 text-muted-foreground"
                    aria-hidden="true"
                  />
                  <Input
                    id="barcode-input"
                    ref={barcodeInputRef}
                    placeholder="Escanea el código"
                    autoComplete="off"
                    inputMode="numeric"
                    className="h-12 pl-11 font-mono text-base placeholder:font-sans"
                    value={barcodeInput}
                    disabled={isScanBusy}
                    onChange={(e) => setBarcodeInput(e.target.value)}
                    onKeyDown={(e) => {
                      if (e.key === 'Enter') void handleBarcodeScan()
                    }}
                    aria-describedby="barcode-hint"
                  />
                </div>
                <Button
                  variant="outline"
                  className="h-12 px-5"
                  onClick={() => void handleBarcodeScan()}
                  disabled={isScanBusy || !barcodeInput.trim()}
                >
                  {isScanBusy ? <Loader2 className="animate-spin" /> : 'Agregar'}
                </Button>
              </div>
              <p id="barcode-hint" className="mt-2 text-[13px] text-muted-foreground">
                El artículo se agrega al escanear{!saleId ? '; la venta se inicia con el primero.' : '.'}
              </p>
            </CardContent>
          </Card>

          <Card>
            <CardContent className="p-5">
              <Label htmlFor="name-search" className="text-sm">
                Buscar por nombre
              </Label>
              <div className="mt-2 flex gap-2">
                <SearchInput
                  id="name-search"
                  placeholder="Nombre del producto"
                  value={searchInput}
                  onChange={(e) => setSearchInput(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') void handleNameSearch()
                  }}
                />
                <Button
                  variant="outline"
                  onClick={() => void handleNameSearch()}
                  disabled={nameSearch.loading}
                >
                  {nameSearch.loading ? <Loader2 className="animate-spin" /> : 'Buscar'}
                </Button>
              </div>

              {nameSearch.notFound && (
                <p className="mt-2 text-[13px] text-muted-foreground" role="status">
                  Ningún producto coincide con “{searchInput.trim()}”. Prueba con otra palabra o escanea la etiqueta.
                </p>
              )}

              {nameSearch.results.length > 0 && (
                <ul className="mt-3 max-h-72 divide-y overflow-y-auto rounded-lg border" aria-label="Productos encontrados">
                  {nameSearch.results.map((variant) => {
                    const rowBusy = busyVariantId === variant.id
                    return (
                      <li key={variant.id} className="flex items-center justify-between gap-3 p-2.5 pl-3">
                        <div className="min-w-0 text-sm">
                          <p className="truncate font-medium">{variant.productName}</p>
                          <p className="text-[13px] text-muted-foreground">
                            {variant.size} · {variant.color} · <span className="font-mono">{variant.sku}</span>
                          </p>
                        </div>
                        <div className="flex shrink-0 items-center gap-3">
                          <span className="text-sm font-medium tabular-nums">{currencyFormatter(variant.effectivePrice)}</span>
                          <Button
                            size="sm"
                            variant="outline"
                            disabled={busyVariantId !== null}
                            onClick={() => handleAddVariant(variant)}
                            aria-label={`Agregar ${variant.productName} ${variant.size} ${variant.color}`}
                          >
                            {rowBusy ? <Loader2 className="animate-spin" /> : <Plus />}
                            <span className="hidden sm:inline">Agregar</span>
                          </Button>
                        </div>
                      </li>
                    )
                  })}
                </ul>
              )}
            </CardContent>
          </Card>

          <Card className="overflow-hidden">
            <CardHeader className="pb-3">
              <CardTitle>
                Artículos
                {itemCount > 0 && <span className="ml-2 font-normal text-muted-foreground tabular-nums">{itemCount}</span>}
              </CardTitle>
            </CardHeader>

            {!sale || itemCount === 0 ? (
              <EmptyState
                icon={ShoppingBag}
                title="La venta está vacía"
                description="Escanea una etiqueta o busca el producto por nombre para agregarlo."
                className="border-t py-10"
              />
            ) : (
              <ul className="divide-y border-t" aria-label="Artículos de la venta">
                {sale.items.map((item) => (
                  <li key={item.id} className="flex items-start gap-3 px-5 py-3">
                    <div className="min-w-0 flex-1">
                      <p className="font-medium text-foreground">{item.productName}</p>
                      <p className="text-[13px] text-muted-foreground">
                        {item.size} · {item.color} · <span className="font-mono">{item.sku}</span>
                        {item.quantity > 1 && <> · {item.quantity} × {currencyFormatter(item.unitPrice)}</>}
                      </p>
                      {item.discountName && (
                        <Badge variant="brand" className="mt-1.5">{item.discountName}</Badge>
                      )}
                    </div>
                    <div className="text-right tabular-nums">
                      {item.discountName && (
                        <p className="text-xs text-muted-foreground line-through">{currencyFormatter(item.originalPrice)}</p>
                      )}
                      <p className={cn('font-medium', item.discountName && 'text-brand')}>{currencyFormatter(item.subtotal)}</p>
                    </div>
                    <Button
                      variant="ghost"
                      size="icon-sm"
                      className="-mr-2 text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                      disabled={removeItem.isPending}
                      onClick={() => removeItem.mutate(item.id)}
                      aria-label={`Quitar ${item.productName} ${item.size} ${item.color}`}
                    >
                      <X />
                    </Button>
                  </li>
                ))}
              </ul>
            )}
          </Card>
        </div>

        {/* 3 · Cobro */}
        <aside className="self-start lg:sticky lg:top-6 lg:col-start-2 lg:row-start-2" aria-label="Resumen de la venta">
          <Card>
            <CardContent className="p-5">
              <TillTotal amount={sale?.totalAmount ?? 0} itemCount={itemCount} />

              <div className="mt-4 flex items-center justify-between text-sm">
                <span className="text-muted-foreground">Pago</span>
                <span className="font-medium">{PAYMENT_LABELS[displayedPaymentMethod]}</span>
              </div>

              <Separator className="my-4" />

              <Button
                size="lg"
                className="w-full"
                disabled={!sale || itemCount === 0 || completeSale.isPending}
                onClick={() => setConfirmComplete(true)}
              >
                {completeSale.isPending && <Loader2 className="animate-spin" />}
                Completar venta
              </Button>

              <Button
                className="mt-2 w-full text-muted-foreground hover:bg-destructive-soft hover:text-destructive"
                variant="ghost"
                disabled={!saleId || cancelSale.isPending}
                onClick={() => setConfirmCancel(true)}
              >
                {cancelSale.isPending && <Loader2 className="animate-spin" />}
                Cancelar venta
              </Button>
            </CardContent>
          </Card>
        </aside>
      </div>

      {confirmComplete && sale && sale.customerId ? (
        <CompleteSaleDialog
          sale={sale}
          isPending={completeSale.isPending}
          onConfirm={(creditAmount) => {
            setConfirmComplete(false)
            completeSale.mutate({ creditAmount })
          }}
          onCancel={() => setConfirmComplete(false)}
        />
      ) : (
        <ConfirmDialog
          open={confirmComplete}
          title="¿Completar venta?"
          description={`Se cobrarán ${currencyFormatter(sale?.totalAmount ?? 0)} en ${PAYMENT_LABELS[displayedPaymentMethod].toLowerCase()}. Se descontará el stock y la venta quedará registrada.`}
          confirmLabel="Completar venta"
          cancelLabel="Volver"
          variant="default"
          onConfirm={() => {
            setConfirmComplete(false)
            completeSale.mutate(undefined)
          }}
          onCancel={() => setConfirmComplete(false)}
        />
      )}

      <ConfirmDialog
        open={confirmCancel}
        title="¿Cancelar venta?"
        description="La venta en borrador será cancelada."
        confirmLabel="Cancelar venta"
        cancelLabel="Seguir con la venta"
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

// Diálogo de confirmación al completar una venta con cliente asociado: permite fijar
// cuánto queda a crédito ("fiado"). Sin cliente, POSPage usa el ConfirmDialog genérico
// de siempre — este formulario solo aparece cuando aplica.
function CompleteSaleDialog({
  sale,
  isPending,
  onConfirm,
  onCancel,
}: {
  sale: Sale
  isPending: boolean
  onConfirm: (creditAmount?: number) => void
  onCancel: () => void
}) {
  const [creditAmount, setCreditAmount] = useState('')
  const [error, setError] = useState<string | null>(null)
  const { data: balance } = useCustomerBalance(sale.customerId)

  function handleConfirm() {
    const result = parseCreditAmount(creditAmount, sale.totalAmount)
    if (!result.ok) {
      setError(result.error)
      return
    }
    onConfirm(result.amount)
  }

  return (
    <Dialog open onOpenChange={(v) => { if (!v) onCancel() }}>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>¿Completar venta?</DialogTitle>
          <DialogDescription>
            Total {currencyFormatter(sale.totalAmount)}. Se descontará el stock y la venta quedará registrada.
          </DialogDescription>
        </DialogHeader>

        <div className="mt-5 flex flex-col gap-1.5">
          <Label htmlFor="credit-amount">Monto a crédito (opcional)</Label>
          <Input
            id="credit-amount"
            type="number"
            min={0}
            max={sale.totalAmount}
            step="0.01"
            placeholder="0.00"
            value={creditAmount}
            onChange={(e) => {
              setCreditAmount(e.target.value)
              setError(null)
            }}
          />
          {error && <p role="alert" className="text-[13px] text-destructive">{error}</p>}
          <p className="text-xs text-muted-foreground">
            {balance
              ? `Crédito disponible del cliente: ${
                  balance.availableCredit != null
                    ? currencyFormatter(balance.availableCredit)
                    : 'sin límite'
                }`
              : 'Total de la venta: ' + currencyFormatter(sale.totalAmount)}
          </p>
        </div>

        <DialogFooter>
          <Button variant="outline" onClick={onCancel}>
            Volver
          </Button>
          <Button onClick={handleConfirm} disabled={isPending}>
            {isPending && <Loader2 className="animate-spin" />}
            Completar venta
          </Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}

// Total a cobrar: la cifra más grande de la pantalla, legible a distancia del mostrador.
function TillTotal({ amount, itemCount }: { amount: number; itemCount: number }) {
  return (
    <div aria-live="polite">
      <p className="text-[13px] font-medium text-muted-foreground">Total a cobrar</p>
      <p className="mt-1 text-4xl font-semibold tracking-tight tabular-nums">{currencyFormatter(amount)}</p>
      <p className="mt-1 text-[13px] text-muted-foreground">
        {itemCount} {itemCount === 1 ? 'artículo' : 'artículos'}
      </p>
    </div>
  )
}
