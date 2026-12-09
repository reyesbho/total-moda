import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { useMemo } from 'react'
import { toast } from 'sonner'
import type { AxiosError } from 'axios'
import { getStocksAction } from '@/admin/actions/inventory/getStocks.action'
import { getVariantAction, type VariantDetail } from '@/admin/actions/inventory/getVariant.action'
import type { StockItem } from '@/admin/actions/inventory/getStocks.action'
import {
  getStocksByVariantsAction,
  searchInventoryVariantsAction,
} from '@/admin/actions/inventory/searchInventory.action'
import { adjustStockAction } from '@/admin/actions/inventory/adjustStock.action'

interface ApiErrorBody {
  detail?: string
  title?: string
}

function extractErrorMessage(error: unknown): string {
  const axiosError = error as AxiosError<ApiErrorBody>
  return (
    axiosError.response?.data?.detail ??
    axiosError.response?.data?.title ??
    'Error inesperado'
  )
}

interface UseStocksParams {
  page?: number
  size?: number
}

export function useStocks(params: UseStocksParams = {}) {
  return useQuery({
    queryKey: ['inventory', 'stocks', params],
    queryFn: () => getStocksAction(params),
  })
}

export function useVariant(variantId: string, options: { enabled?: boolean } = {}) {
  return useQuery({
    queryKey: ['variants', variantId],
    queryFn: () => getVariantAction(variantId),
    enabled: options.enabled ?? true,
  })
}

export interface InventorySearchRow {
  item: StockItem
  variant: VariantDetail
}

/**
 * Búsqueda del inventario: variantes por nombre/SKU/código de barras (product-service) + su stock
 * en una sola llamada (inventory-service). Variantes sin registro de stock se muestran con cantidad 0.
 * Las query keys empiezan con ['inventory', 'stocks'] para refrescarse tras un ajuste.
 */
export function useInventorySearch(query: string, page: number, size: number) {
  const variants = useQuery({
    queryKey: ['inventory', 'stocks', 'search', query, page, size],
    queryFn: () => searchInventoryVariantsAction(query, page, size),
    enabled: query.length > 0,
    placeholderData: keepPreviousData,
  })

  const variantIds = useMemo(() => (variants.data?.content ?? []).map((v) => v.id), [variants.data])

  const stocks = useQuery({
    queryKey: ['inventory', 'stocks', 'by-variants', variantIds],
    queryFn: () => getStocksByVariantsAction(variantIds),
    enabled: variantIds.length > 0,
    placeholderData: keepPreviousData,
  })

  const rows = useMemo<InventorySearchRow[]>(() => {
    const byVariant = new Map((stocks.data ?? []).map((s) => [s.variantId, s]))
    return (variants.data?.content ?? []).map((v) => ({
      item: byVariant.get(v.id) ?? { id: `sin-registro-${v.id}`, variantId: v.id, quantity: 0, updatedAt: '' },
      variant: {
        variantId: v.id,
        productId: v.productId,
        productName: v.productName,
        size: v.size,
        color: v.color,
        sku: v.sku,
        barcode: null,
        effectivePrice: v.effectivePrice,
        active: v.active,
      },
    }))
  }, [variants.data, stocks.data])

  return {
    rows,
    page: variants.data,
    isLoading: variants.isLoading || (variantIds.length > 0 && stocks.isLoading),
    isError: variants.isError || stocks.isError,
  }
}

export function useAdjustStock() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: adjustStockAction,
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: ['inventory', 'stocks'] })
      toast.success('Stock actualizado')
    },
    onError: (error) => toast.error(extractErrorMessage(error)),
  })
}
