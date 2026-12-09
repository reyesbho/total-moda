import { useMemo } from 'react'
import { useQuery } from '@tanstack/react-query'
import { getVariantAvailabilityAction } from '@/shop/actions/getVariantAvailability.action'
import type { VariantAvailability } from '@/interfaces'

/**
 * Disponibilidad pública por variante. Mientras carga (o si el servicio de inventario falla)
 * devuelve un mapa vacío: la UI no marca nada como agotado en ese caso.
 */
export function useVariantAvailability(variantIds: string[]) {
  const sortedIds = useMemo(() => [...variantIds].sort(), [variantIds])

  const query = useQuery({
    queryKey: ['variant-availability', sortedIds],
    queryFn: () => getVariantAvailabilityAction(sortedIds),
    enabled: sortedIds.length > 0,
    staleTime: 1000 * 60, // 1 min — el stock cambia con cada venta
    retry: false,
  })

  const byVariantId = useMemo(() => {
    const map = new Map<string, VariantAvailability>()
    for (const item of query.data ?? []) map.set(item.variantId, item)
    return map
  }, [query.data])

  return { byVariantId, isLoading: query.isLoading, isError: query.isError }
}
