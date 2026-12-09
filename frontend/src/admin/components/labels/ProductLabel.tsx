import { Ean13Barcode } from './Ean13Barcode'
import { currencyFormatter } from '@/lib/utils'

/**
 * Ancho del símbolo dentro de la etiqueta de 50 mm (2 mm de margen a cada lado, más
 * holgura). Con 113 módulos da un módulo de ~0.37 mm, es decir ~112% de la magnificación
 * nominal EAN-13 (0.33 mm) — por encima del 80% mínimo que exige GS1.
 */
const BARCODE_WIDTH_MM = 42
const BARCODE_HEIGHT_MM = 11

export interface ProductLabelData {
  productName: string
  size: string
  color: string
  sku: string
  /** EAN-13 ya validado. */
  barcode: string
  price: number
}

/**
 * Una etiqueta de 50 x 30 mm para impresora térmica.
 *
 * Las medidas viven en `.tm-label*` (src/index.css) en milímetros, no en clases de
 * Tailwind: el destino es papel físico y el ancho real del módulo es lo que determina
 * si el lector resuelve el código o no.
 */
export function ProductLabel({ productName, size, color, sku, barcode, price }: ProductLabelData) {
  return (
    <div className="tm-label">
      <div className="tm-label__name">{productName}</div>

      <div className="tm-label__meta">
        <span className="tm-label__variant">{size} · {color}</span>
        <span className="tm-label__sku">{sku}</span>
      </div>

      <Ean13Barcode value={barcode} widthMm={BARCODE_WIDTH_MM} heightMm={BARCODE_HEIGHT_MM} />

      <div className="tm-label__code">{barcode}</div>
      <div className="tm-label__price">{currencyFormatter(price)}</div>
    </div>
  )
}
