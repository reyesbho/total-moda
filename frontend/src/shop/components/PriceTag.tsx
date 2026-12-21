import { cn, currencyFormatter } from '@/lib/utils'
import type { AppliedDiscount } from '@/interfaces'

function discountLabel(discount: AppliedDiscount): string {
  return discount.type === 'PERCENTAGE'
    ? `-${Number(discount.value)}%`
    : `-${currencyFormatter(discount.value)}`
}

interface DiscountBadgeProps {
  discount: AppliedDiscount
  className?: string
}

export const DiscountBadge: React.FC<DiscountBadgeProps> = ({ discount, className }) => (
  <span
    className={cn(
      'inline-flex items-center rounded-md bg-brand px-2 py-0.5 text-xs font-semibold text-brand-foreground tabular-nums',
      className
    )}
    title={discount.name}
  >
    {discountLabel(discount)}
  </span>
)

interface PriceTagProps {
  price: number
  finalPrice?: number
  size?: 'md' | 'lg'
  className?: string
}

/** Muestra el precio final y, si hay descuento, el precio original tachado. */
const PriceTag: React.FC<PriceTagProps> = ({ price, finalPrice, size = 'md', className }) => {
  const hasDiscount = finalPrice != null && finalPrice < price
  const shown = hasDiscount ? finalPrice : price

  return (
    <span className={cn('inline-flex flex-wrap items-baseline gap-x-2', className)}>
      <span
        className={cn(
          'font-semibold tabular-nums',
          size === 'lg' ? 'text-[1.75rem] tracking-tight' : 'text-[15px]',
          hasDiscount && 'text-brand'
        )}
      >
        {currencyFormatter(shown)}
      </span>
      {hasDiscount && (
        <s className={cn('text-muted-foreground tabular-nums', size === 'lg' ? 'text-base' : 'text-[13px]')}>
          <span className="sr-only">Antes </span>
          {currencyFormatter(price)}
        </s>
      )}
    </span>
  )
}

export default PriceTag
