/**
 * Codificación EAN-13 (GS1 General Specifications, §5.2.2.3).
 *
 * El backend genera los códigos con prefijo interno "200" (VariantService.buildEan13),
 * pero el campo `barcode` de la variante es libre: el usuario puede teclear cualquier
 * cadena ASCII de hasta 50 caracteres. Por eso todo lo que se vaya a imprimir pasa
 * primero por `isValidEan13` — dibujar barras EAN-13 a partir de una cadena que no lo
 * es produce una etiqueta que ningún lector puede resolver.
 */

// Dígitos del grupo izquierdo con paridad impar.
const L_CODES = [
  '0001101', '0011001', '0010011', '0111101', '0100011',
  '0110001', '0101111', '0111011', '0110111', '0001011',
]

// Dígitos del grupo izquierdo con paridad par (el R invertido).
const G_CODES = [
  '0100111', '0110011', '0011011', '0100001', '0011101',
  '0111001', '0000101', '0010001', '0001001', '0010111',
]

// Dígitos del grupo derecho (el complemento de L).
const R_CODES = [
  '1110010', '1100110', '1101100', '1000010', '1011100',
  '1001110', '1010000', '1000100', '1001000', '1110100',
]

/**
 * El primer dígito no se dibuja: se codifica en el patrón de paridades de los seis
 * dígitos del grupo izquierdo. Por eso un EAN-13 ocupa lo mismo que un EAN-12.
 */
const PARITY_PATTERNS = [
  'LLLLLL', 'LLGLGG', 'LLGGLG', 'LLGGGL', 'LGLLGG',
  'LGGLLG', 'LGGGLL', 'LGLGLG', 'LGLGGL', 'LGGLGL',
]

const GUARD_START = '101'
const GUARD_CENTER = '01010'
const GUARD_END = '101'

/** Módulos de zona muda. Sin ellos el lector no detecta dónde empieza y termina el símbolo. */
export const QUIET_ZONE_LEFT = 11
export const QUIET_ZONE_RIGHT = 7

/** Módulos codificados (sin zonas mudas): 3 + 42 + 5 + 42 + 3. */
export const SYMBOL_MODULES = 95

/** Ancho total del dibujo, zonas mudas incluidas. */
export const TOTAL_MODULES = QUIET_ZONE_LEFT + SYMBOL_MODULES + QUIET_ZONE_RIGHT

/**
 * Rangos (dentro de los 95 módulos) ocupados por barras de guarda. Se dibujan más
 * largas que las de datos, que es la convención visual del símbolo.
 */
const GUARD_RANGES: ReadonlyArray<readonly [number, number]> = [
  [0, 2],   // guarda inicial
  [45, 49], // guarda central
  [92, 94], // guarda final
]

/**
 * Dígito verificador EAN-13 sobre los 12 primeros dígitos.
 *
 * Réplica exacta de `VariantService.calculateEan13CheckDigit` del product-service:
 * pesos alternos 1,3,1,3... (posición 0-indexada par = peso 1) y el doble módulo 10
 * para que una suma múltiplo de 10 devuelva 0 y no 10.
 */
export function ean13CheckDigit(twelveDigits: string): number {
  if (!/^\d{12}$/.test(twelveDigits)) {
    throw new Error(`Se requieren exactamente 12 dígitos, se recibió: "${twelveDigits}"`)
  }
  let sum = 0
  for (let i = 0; i < 12; i++) {
    sum += Number(twelveDigits[i]) * (i % 2 === 0 ? 1 : 3)
  }
  return (10 - (sum % 10)) % 10
}

/** true sólo si son 13 dígitos y el verificador cuadra. */
export function isValidEan13(code: string | null | undefined): code is string {
  if (!code || !/^\d{13}$/.test(code)) return false
  return ean13CheckDigit(code.slice(0, 12)) === Number(code[12])
}

/**
 * Convierte el código en su cadena de 95 módulos ('1' = barra, '0' = espacio),
 * sin zonas mudas.
 */
export function encodeEan13(code: string): string {
  if (!isValidEan13(code)) {
    throw new Error(`No es un EAN-13 válido: "${code}"`)
  }

  const digits = code.split('').map(Number)
  const parity = PARITY_PATTERNS[digits[0]]

  let left = ''
  for (let i = 0; i < 6; i++) {
    const digit = digits[i + 1]
    left += parity[i] === 'L' ? L_CODES[digit] : G_CODES[digit]
  }

  let right = ''
  for (let i = 0; i < 6; i++) {
    right += R_CODES[digits[i + 7]]
  }

  return GUARD_START + left + GUARD_CENTER + right + GUARD_END
}

export interface BarcodeBar {
  /** Posición del borde izquierdo, en módulos, contando desde la zona muda. */
  x: number
  /** Ancho en módulos (1 a 4). */
  width: number
  /** Si es barra de guarda, para dibujarla más larga. */
  isGuard: boolean
}

/**
 * Agrupa los módulos en barras listas para dibujar.
 *
 * Los módulos '1' contiguos se fusionan en un solo rectángulo a propósito: dibujarlos
 * como rectángulos separados deja costuras subpíxel al rasterizar, y sobre una etiqueta
 * térmica de 50 mm esas costuras se convierten en lecturas fallidas.
 *
 * Ninguna barra cruza el límite entre zona de datos y guarda (todo código L/G termina en
 * '1' seguido de guarda que abre en '0', y todo R abre en '1' tras guarda que cierra en
 * '0'), así que clasificar la barra por su módulo inicial es suficiente.
 */
export function buildEan13Bars(code: string): BarcodeBar[] {
  const modules = encodeEan13(code)
  const bars: BarcodeBar[] = []

  let index = 0
  while (index < modules.length) {
    if (modules[index] === '0') {
      index++
      continue
    }
    const start = index
    while (index < modules.length && modules[index] === '1') index++

    bars.push({
      x: QUIET_ZONE_LEFT + start,
      width: index - start,
      isGuard: GUARD_RANGES.some(([from, to]) => start >= from && start <= to),
    })
  }

  return bars
}
