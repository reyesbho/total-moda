import { useEffect, useMemo, useState } from 'react'
import { createPortal } from 'react-dom'
import { Printer, AlertCircle } from 'lucide-react'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import {
  Dialog,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
} from '@/components/ui/dialog'
import { ProductLabel } from './ProductLabel'
import type { ProductLabelData } from './ProductLabel'
import { isValidEan13 } from '@/lib/ean13'
import type { ProductVariant } from '@/interfaces'

/**
 * Tope de etiquetas por tirada. Cada una monta un SVG de ~30 rectángulos, así que
 * varios miles congelarían la pestaña antes de llegar al diálogo de impresión.
 */
const MAX_LABELS = 300

const MAX_PER_VARIANT = 99

interface PrintLabelsDialogProps {
  open: boolean
  onClose: () => void
  productName: string
  variants: ProductVariant[]
  /**
   * Si viene, sólo esa variante arranca con cantidad 1 (impresión desde la fila).
   * Si no, arrancan todas las imprimibles en 1.
   */
  focusVariantId?: string | null
}

export function PrintLabelsDialog({
  open,
  onClose,
  productName,
  variants,
  focusVariantId,
}: PrintLabelsDialogProps) {
  const [quantities, setQuantities] = useState<Record<string, number>>({})

  // Una variante es imprimible sólo si su barcode es un EAN-13 válido. El campo admite
  // cualquier ASCII, y dibujar barras EAN-13 sobre algo que no lo es produce una
  // etiqueta que ningún lector resuelve — mejor excluirla y decir por qué.
  const printable = useMemo(
    () => variants.filter((v) => isValidEan13(v.barcode)),
    [variants]
  )
  // Se separan los dos motivos porque la acción del usuario es distinta: uno necesita
  // generar un código, el otro corregir el que ya tiene.
  const withoutCode = useMemo(() => variants.filter((v) => !v.barcode), [variants])
  const withBadCode = useMemo(
    () => variants.filter((v) => v.barcode && !isValidEan13(v.barcode)),
    [variants]
  )

  // Se reinicia en cada apertura para que no arrastre las cantidades de la tirada previa.
  useEffect(() => {
    if (!open) return
    setQuantities(
      Object.fromEntries(
        printable.map((v) => [v.id, focusVariantId ? (v.id === focusVariantId ? 1 : 0) : 1])
      )
    )
  }, [open, focusVariantId, printable])

  function setQuantity(variantId: string, raw: string) {
    const parsed = Number.parseInt(raw, 10)
    const value = Number.isNaN(parsed) ? 0 : Math.min(Math.max(parsed, 0), MAX_PER_VARIANT)
    setQuantities((prev) => ({ ...prev, [variantId]: value }))
  }

  // Expande cada variante en tantas etiquetas como pidió el usuario. La clave va fuera
  // del payload: `ProductLabelData` se difunde con spread y `key` no puede viajar ahí.
  const labels = useMemo<Array<{ id: string; data: ProductLabelData }>>(() => {
    const out: Array<{ id: string; data: ProductLabelData }> = []
    for (const variant of printable) {
      const qty = quantities[variant.id] ?? 0
      for (let i = 0; i < qty && out.length < MAX_LABELS; i++) {
        out.push({
          id: `${variant.id}-${i}`,
          data: {
            productName,
            size: variant.size,
            color: variant.color,
            sku: variant.sku,
            barcode: variant.barcode as string,
            price: variant.effectivePrice,
          },
        })
      }
    }
    return out
  }, [printable, quantities, productName])

  const requested = printable.reduce((sum, v) => sum + (quantities[v.id] ?? 0), 0)
  const truncated = requested > MAX_LABELS

  return (
    <>
      <Dialog open={open} onOpenChange={(next) => { if (!next) onClose() }}>
        <DialogContent className="max-w-lg">
          <DialogHeader>
            <DialogTitle>Imprimir etiquetas</DialogTitle>
            <DialogDescription>
              Formato 50 × 30 mm, una etiqueta por página. Elige cuántas necesitas de cada variante.
            </DialogDescription>
          </DialogHeader>

          {printable.length === 0 ? (
            <p className="mt-4 text-sm text-muted-foreground">
              Ninguna variante tiene un código de barras EAN-13 válido. Asigna uno desde la
              variante (botón <span className="font-medium">Generar</span>) antes de imprimir.
            </p>
          ) : (
            <div className="mt-4 space-y-2 max-h-64 overflow-y-auto pr-1">
              {printable.map((v) => (
                <div
                  key={v.id}
                  className="flex items-center gap-3 rounded-lg border px-3 py-2"
                >
                  <div className="min-w-0 flex-1">
                    <p className="text-sm font-medium text-foreground truncate">
                      {v.size} · {v.color}
                    </p>
                    <p className="text-xs font-mono text-muted-foreground truncate">{v.barcode}</p>
                  </div>
                  <Input
                    type="number"
                    min={0}
                    max={MAX_PER_VARIANT}
                    className="h-9 w-20 text-center"
                    value={quantities[v.id] ?? 0}
                    onChange={(e) => setQuantity(v.id, e.target.value)}
                    aria-label={`Cantidad de etiquetas para ${v.size} ${v.color}`}
                  />
                </div>
              ))}
            </div>
          )}

          {(withoutCode.length > 0 || withBadCode.length > 0) && (
            <div className="mt-3 space-y-2">
              {withoutCode.length > 0 && (
                <div className="flex gap-2 rounded-lg border border-warning/20 bg-warning-soft p-3" role="note">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  <p className="text-[13px] text-warning">
                    Sin código de barras, no se {withoutCode.length === 1 ? 'imprime' : 'imprimen'}:{' '}
                    <span className="font-medium">
                      {withoutCode.map((v) => `${v.size}·${v.color}`).join(', ')}
                    </span>
                    . Edita la variante y usa <span className="font-medium">Generar</span>.
                  </p>
                </div>
              )}
              {withBadCode.length > 0 && (
                <div className="flex gap-2 rounded-lg border border-warning/20 bg-warning-soft p-3" role="note">
                  <AlertCircle className="mt-0.5 size-4 shrink-0 text-warning" aria-hidden="true" />
                  <p className="text-[13px] text-warning">
                    Con un código que no es EAN-13 válido (13 dígitos y verificador correcto),
                    no se {withBadCode.length === 1 ? 'imprime' : 'imprimen'}:{' '}
                    <span className="font-medium">
                      {withBadCode.map((v) => `${v.size}·${v.color} (${v.barcode})`).join(', ')}
                    </span>
                  </p>
                </div>
              )}
            </div>
          )}

          {/* Vista previa: la etiqueta real a tamaño real, para verificar antes de gastar rollo. */}
          {labels.length > 0 && (
            <div className="mt-4">
              <p className="text-xs font-medium text-muted-foreground mb-2">
                Vista previa (tamaño real)
              </p>
              <div className="flex justify-center rounded-lg bg-canvas border border-border p-4">
                <div className="border border-dashed border-input">
                  <ProductLabel {...labels[0].data} />
                </div>
              </div>
            </div>
          )}

          {truncated && (
            <p className="mt-3 text-[13px] text-warning" role="status">
              Pediste {requested} etiquetas; se imprimirán las primeras {MAX_LABELS}.
            </p>
          )}

          <DialogFooter>
            <Button type="button" variant="outline" onClick={onClose}>
              Cancelar
            </Button>
            <Button
              type="button"
              onClick={() => window.print()}
              disabled={labels.length === 0}
            >
              <Printer />
              Imprimir {labels.length > 0 ? `${labels.length} ` : ''}
              {labels.length === 1 ? 'etiqueta' : 'etiquetas'}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/*
        El pliego vive fuera de #root porque la regla de impresión oculta #root entero.
        Está montado (invisible) mientras el diálogo está abierto, así que `window.print()`
        no necesita esperar a que React pinte nada.
      */}
      {open &&
        labels.length > 0 &&
        createPortal(
          <div id="print-root">
            {labels.map((label) => (
              <ProductLabel key={label.id} {...label.data} />
            ))}
          </div>,
          document.body
        )}
    </>
  )
}
