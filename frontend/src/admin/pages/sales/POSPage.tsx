import { useState } from 'react'
import { useSearchParams } from 'react-router-dom'
import { Loader2, Search, X } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { Textarea } from '@/components/ui/textarea'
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
import { searchVariantsByNameAction } from '@/admin/actions/sales/searchVariants.action'
import { useAuthStore } from '@/auth/store/auth.store'
import { cn, currencyFormatter } from '@/lib/utils'
import type { PaymentMethod, VariantSearchResult } from '@/interfaces'

type Step = 'setup' | 'items'

interface NameSearchState {
  loading: boolean
  results: VariantSearchResult[]
  notFound: boolean
}

export default function POSPage() {
  const { user } = useAuthStore()
  const role = user?.role ?? 'CAJERO'

  const [searchParams] = useSearchParams()
  const resumeSaleId = searchParams.get('saleId')

  const [step, setStep] = useState<Step>(resumeSaleId ? 'items' : 'setup')
  const [saleId, setSaleId] = useState<string | null>(resumeSaleId)
  const [paymentMethod, setPaymentMethod] = useState<PaymentMethod>('CASH')
  const [notes, setNotes] = useState('')

  const [searchInput, setSearchInput] = useState('')
  const [nameSearch, setNameSearch] = useState<NameSearchState>({
    loading: false,
    results: [],
    notFound: false,
  })

  const [confirmComplete, setConfirmComplete] = useState(false)
  const [confirmCancel, setConfirmCancel] = useState(false)

  const { data: sale } = useSale(saleId)

  const createSale = useCreateSale((id) => {
    setSaleId(id)
    setStep('items')
  })

  const addItem = useAddSaleItem(saleId ?? '')
  const removeItem = useRemoveSaleItem(saleId ?? '')
  const completeSale = useCompleteSale(saleId ?? '')
  const cancelSale = useCancelSale(saleId ?? '', role)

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

  function handleAddVariant(variantId: string) {
    if (!saleId) return
    addItem.mutate({ variantId, quantity: 1 })
  }

  const paymentOptions: { value: PaymentMethod; label: string }[] = [
    { value: 'CASH', label: 'Efectivo' },
    { value: 'CARD', label: 'Tarjeta' },
    { value: 'CHECK', label: 'Cheque' },
  ]

  return (
    <div>
      <h1 className="text-2xl font-semibold text-gray-900">
        {resumeSaleId ? 'Continuar venta' : 'Nueva venta'}
      </h1>

      {step === 'setup' && (
        <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm max-w-md mt-6">
          <h2 className="text-lg font-semibold mb-4">Método de pago</h2>

          <RadioGroup
            value={paymentMethod}
            onValueChange={(v) => setPaymentMethod(v as PaymentMethod)}
            className="flex gap-4"
          >
            {paymentOptions.map((opt) => (
              <label
                key={opt.value}
                className={cn(
                  'flex items-center gap-2 cursor-pointer rounded-lg border p-3 flex-1',
                  paymentMethod === opt.value
                    ? 'bg-blue-50 border-blue-500'
                    : 'hover:bg-gray-50'
                )}
              >
                <RadioGroupItem value={opt.value} id={`pm-${opt.value}`} />
                <Label htmlFor={`pm-${opt.value}`} className="cursor-pointer font-normal">
                  {opt.label}
                </Label>
              </label>
            ))}
          </RadioGroup>

          <div className="mt-4">
            <Label htmlFor="notes" className="mb-1.5 block text-sm">
              Notas (opcional)
            </Label>
            <Textarea
              id="notes"
              rows={2}
              placeholder="Notas sobre la venta..."
              value={notes}
              onChange={(e) => setNotes(e.target.value)}
            />
          </div>

          <Button
            className="mt-6 w-full"
            disabled={createSale.isPending}
            onClick={() =>
              createSale.mutate({
                paymentMethod,
                notes: notes.trim() || undefined,
              })
            }
          >
            {createSale.isPending && <Loader2 className="mr-2 h-4 w-4 animate-spin" />}
            Crear venta
          </Button>
        </div>
      )}

      {step === 'items' && saleId && (
        <div className="grid lg:grid-cols-3 gap-6 mt-6">
          <div className="lg:col-span-2 space-y-4">
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Agregar producto</h2>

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
                  {nameSearch.results.map((variant) => (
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
                        <p className="text-gray-700 font-medium mt-0.5">
                          {currencyFormatter(variant.effectivePrice)}
                        </p>
                      </div>
                      <Button
                        size="sm"
                        disabled={addItem.isPending}
                        onClick={() => handleAddVariant(variant.id)}
                      >
                        {addItem.isPending ? (
                          <Loader2 className="h-3.5 w-3.5 animate-spin" />
                        ) : (
                          'Agregar'
                        )}
                      </Button>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm">
              <h2 className="text-lg font-semibold mb-4">Ítems de la venta</h2>

              {!sale || sale.items.length === 0 ? (
                <p className="text-muted-foreground text-sm text-center py-8">
                  Sin productos. Agrega productos usando el buscador.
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
                        <TableCell>{currencyFormatter(item.subtotal)}</TableCell>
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

          <div>
            <div className="bg-white rounded-xl border border-gray-200 p-6 shadow-sm sticky top-6">
              <h2 className="text-lg font-semibold mb-4">Resumen</h2>

              <div className="flex justify-between mb-2">
                <span className="text-sm text-gray-600">Ítems:</span>
                <span className="text-sm font-medium">{sale?.items.length ?? 0}</span>
              </div>

              <Separator className="my-3" />

              <div className="flex justify-between">
                <span className="text-lg font-semibold text-gray-900">Total:</span>
                <span className="text-2xl font-bold text-gray-900">
                  {currencyFormatter(sale?.totalAmount ?? 0)}
                </span>
              </div>

              <Separator className="my-4" />

              <Button
                className="w-full"
                disabled={!sale || sale.items.length === 0 || completeSale.isPending}
                onClick={() => setConfirmComplete(true)}
              >
                {completeSale.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Completar venta
              </Button>

              <Button
                className="w-full mt-2 text-destructive"
                variant="outline"
                disabled={cancelSale.isPending}
                onClick={() => setConfirmCancel(true)}
              >
                {cancelSale.isPending && (
                  <Loader2 className="mr-2 h-4 w-4 animate-spin" />
                )}
                Cancelar venta
              </Button>
            </div>
          </div>
        </div>
      )}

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
