import { describe, expect, it } from 'vitest'
import { SYMBOL_MODULES, buildEan13Bars, ean13CheckDigit, encodeEan13, isValidEan13 } from './ean13'

describe('ean13CheckDigit', () => {
  it.each([
    ['400638133393', 1],
    ['590123412345', 7],
    ['000000000000', 0], // suma múltiplo de 10 → 0, no 10
  ])('calcula el verificador de %s → %i', (digits, expected) => {
    expect(ean13CheckDigit(digits)).toBe(expected)
  })

  it.each(['12345', '40063813339a', '4006381333931'])('rechaza entradas que no son 12 dígitos: %s', (input) => {
    expect(() => ean13CheckDigit(input)).toThrow(/12 dígitos/)
  })
})

describe('isValidEan13', () => {
  it('acepta códigos con verificador correcto', () => {
    expect(isValidEan13('4006381333931')).toBe(true)
    expect(isValidEan13('5901234123457')).toBe(true)
  })

  it.each([null, undefined, '', '4006381333932', '400638133393', 'abcdefghijklm'])(
    'rechaza %s',
    (input) => {
      expect(isValidEan13(input)).toBe(false)
    },
  )
})

describe('encodeEan13', () => {
  it('produce 95 módulos con las guardas de inicio, centro y fin', () => {
    const modules = encodeEan13('4006381333931')

    expect(modules).toHaveLength(SYMBOL_MODULES)
    expect(modules).toMatch(/^[01]+$/)
    expect(modules.startsWith('101')).toBe(true)
    expect(modules.slice(45, 50)).toBe('01010')
    expect(modules.endsWith('101')).toBe(true)
  })

  it('rechaza un código inválido', () => {
    expect(() => encodeEan13('4006381333932')).toThrow(/No es un EAN-13 válido/)
  })
})

describe('buildEan13Bars', () => {
  it('fusiona módulos contiguos sin perder ninguna barra', () => {
    const modules = encodeEan13('5901234123457')
    const bars = buildEan13Bars('5901234123457')
    const blackModules = modules.split('').filter((m) => m === '1').length

    expect(bars.reduce((sum, bar) => sum + bar.width, 0)).toBe(blackModules)
    expect(bars.every((bar) => bar.width >= 1 && bar.width <= 4)).toBe(true)
    // 2 barras por cada guarda de inicio y fin, 2 en la central
    expect(bars.filter((bar) => bar.isGuard)).toHaveLength(6)
  })
})
