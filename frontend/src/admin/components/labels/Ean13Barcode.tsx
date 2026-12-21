import { useMemo } from 'react'
import { buildEan13Bars, TOTAL_MODULES } from '@/lib/ean13'

/**
 * Altura de las barras en unidades del viewBox. Las de guarda sobresalen por debajo,
 * como en cualquier EAN-13 impreso.
 */
const BAR_HEIGHT = 30
const GUARD_HEIGHT = 34
const VIEW_HEIGHT = GUARD_HEIGHT

interface Ean13BarcodeProps {
  /** Debe ser un EAN-13 válido; el llamador filtra con `isValidEan13`. */
  value: string
  /** Ancho físico del dibujo, zonas mudas incluidas. */
  widthMm: number
  heightMm: number
}

/**
 * Dibuja el símbolo EAN-13 como SVG.
 *
 * SVG y no canvas a propósito: el canvas se rasteriza a la resolución de pantalla y al
 * mandarlo a una térmica de 203 dpi las barras salen difuminadas. El SVG lo rasteriza
 * la impresora a su propia resolución, que es lo que mantiene los bordes limpios.
 */
export function Ean13Barcode({ value, widthMm, heightMm }: Ean13BarcodeProps) {
  const bars = useMemo(() => buildEan13Bars(value), [value])

  return (
    <svg
      width={`${widthMm}mm`}
      height={`${heightMm}mm`}
      viewBox={`0 0 ${TOTAL_MODULES} ${VIEW_HEIGHT}`}
      // El escalado no uniforme es inofensivo aquí (todo son rectángulos) y permite
      // fijar alto y ancho físicos de forma independiente.
      preserveAspectRatio="none"
      role="img"
      aria-label={`Código de barras ${value}`}
      shapeRendering="crispEdges"
    >
      {/* Fondo blanco explícito: las zonas mudas sólo funcionan si son blancas de verdad,
          no si heredan el color del papel o del contenedor. */}
      <rect x="0" y="0" width={TOTAL_MODULES} height={VIEW_HEIGHT} fill="#fff" />
      {bars.map((bar) => (
        <rect
          key={bar.x}
          x={bar.x}
          y="0"
          width={bar.width}
          height={bar.isGuard ? GUARD_HEIGHT : BAR_HEIGHT}
          fill="#000"
        />
      ))}
    </svg>
  )
}
