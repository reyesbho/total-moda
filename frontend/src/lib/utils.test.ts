import { describe, expect, it } from 'vitest'
import { AxiosError, AxiosHeaders } from 'axios'
import { cn, currencyFormatter, formatDate } from './utils'
import { extractErrorMessage } from './api-error'

describe('currencyFormatter', () => {
  it('formatea en pesos mexicanos', () => {
    expect(currencyFormatter(1234.5)).toMatch(/\$\s?1,234\.50/)
    expect(currencyFormatter(0)).toMatch(/\$\s?0\.00/)
  })

  it('muestra un guion para valores ausentes', () => {
    expect(currencyFormatter(null)).toBe('—')
    expect(currencyFormatter(undefined)).toBe('—')
  })
})

describe('formatDate', () => {
  it('muestra un guion para valores ausentes', () => {
    expect(formatDate(null)).toBe('—')
    expect(formatDate('')).toBe('—')
  })

  it('formatea fechas ISO', () => {
    expect(formatDate('2026-12-21T12:00:00Z')).toMatch(/21\/12\/2026/)
  })
})

describe('cn', () => {
  it('combina clases y resuelve conflictos de Tailwind', () => {
    const hidden = false
    expect(cn('px-2', hidden && 'hidden', 'px-4')).toBe('px-4')
  })
})

describe('extractErrorMessage', () => {
  function apiError(data: unknown) {
    const headers = new AxiosHeaders()
    return new AxiosError('fallo', 'ERR_BAD_REQUEST', { headers }, null, {
      data,
      status: 400,
      statusText: 'Bad Request',
      headers: {},
      config: { headers },
    })
  }

  it('prefiere el detail del ProblemDetail', () => {
    expect(extractErrorMessage(apiError({ title: 'Bad Request', detail: 'Stock insuficiente' }))).toBe(
      'Stock insuficiente',
    )
  })

  it('usa el title si no hay detail', () => {
    expect(extractErrorMessage(apiError({ title: 'Conflicto' }))).toBe('Conflicto')
  })

  it('devuelve un mensaje genérico para errores sin respuesta', () => {
    expect(extractErrorMessage(new Error('Network Error'))).toBe('Error inesperado')
  })
})
