/** Estado de filtros del catálogo, guardado en la URL para que se pueda compartir y volver atrás. */

export interface CatalogFilterValues {
  categoryId?: number
  subcategoryId?: number
  brandId?: number
  sizes: string[]
  colors: string[]
  minPrice?: number
  maxPrice?: number
}

export const SORT_OPTIONS = [
  { value: '', label: 'Más recientes' },
  { value: 'basePrice,asc', label: 'Precio: menor a mayor' },
  { value: 'basePrice,desc', label: 'Precio: mayor a menor' },
  { value: 'name,asc', label: 'Nombre: A–Z' },
] as const

const FILTER_KEYS = ['categoryId', 'subcategoryId', 'brandId', 'sizes', 'colors', 'minPrice', 'maxPrice'] as const

function parseNumber(value: string | null): number | undefined {
  if (value == null || value.trim() === '') return undefined
  const n = Number(value)
  return Number.isFinite(n) ? n : undefined
}

function parseList(value: string | null): string[] {
  return value ? value.split(',').map((v) => v.trim()).filter(Boolean) : []
}

export function readFilters(params: URLSearchParams): CatalogFilterValues {
  return {
    categoryId: parseNumber(params.get('categoryId')),
    subcategoryId: parseNumber(params.get('subcategoryId')),
    brandId: parseNumber(params.get('brandId')),
    sizes: parseList(params.get('sizes')),
    colors: parseList(params.get('colors')),
    minPrice: parseNumber(params.get('minPrice')),
    maxPrice: parseNumber(params.get('maxPrice')),
  }
}

/** Aplica cambios de filtros sobre los params actuales; siempre vuelve a la página 0. */
export function writeFilters(params: URLSearchParams, updates: Partial<CatalogFilterValues>): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const [key, value] of Object.entries(updates)) {
    const serialized = Array.isArray(value) ? value.join(',') : value != null ? String(value) : ''
    if (serialized) next.set(key, serialized)
    else next.delete(key)
  }
  next.delete('page')
  return next
}

export function clearFilters(params: URLSearchParams): URLSearchParams {
  const next = new URLSearchParams(params)
  for (const key of FILTER_KEYS) next.delete(key)
  next.delete('page')
  return next
}

export function countActiveFilters(values: CatalogFilterValues): number {
  return (
    (values.categoryId != null ? 1 : 0) +
    (values.subcategoryId != null ? 1 : 0) +
    (values.brandId != null ? 1 : 0) +
    values.sizes.length +
    values.colors.length +
    (values.minPrice != null || values.maxPrice != null ? 1 : 0)
  )
}
