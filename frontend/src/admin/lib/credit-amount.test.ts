import { describe, expect, it } from 'vitest'
import { parseCreditAmount } from './credit-amount'

describe('parseCreditAmount', () => {
  const total = 500

  it.each(['', '   '])('vacío significa venta sin crédito (%j)', (raw) => {
    expect(parseCreditAmount(raw, total)).toEqual({ ok: true, amount: undefined })
  })

  it.each([
    ['0', 0],
    ['120.50', 120.5],
    [' 300 ', 300],
    ['500', 500], // todo a crédito
  ])('acepta %j', (raw, amount) => {
    expect(parseCreditAmount(raw, total)).toEqual({ ok: true, amount })
  })

  it.each(['-1', '500.01', 'abc', '1e9'])('rechaza %j', (raw) => {
    const result = parseCreditAmount(raw, total)

    expect(result.ok).toBe(false)
    if (!result.ok) expect(result.error).toMatch(/entre 0 y \$\s?500\.00/)
  })
})
