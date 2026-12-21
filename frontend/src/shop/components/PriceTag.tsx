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
      'inline-flex items-center rounded-full bg-red-600 px-2 py-0.5 text-xs font-semibold text-white',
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
          'font-semibold',
          size === 'lg' ? 'text-2xl' : 'text-base sm:text-lg',
          hasDiscount && 'text-red-600'
        )}
      >
        {currencyFormatter(shown)}
      </span>
      {hasDiscount && (
        <s className={cn('text-muted-foreground', size === 'lg' ? 'text-base' : 'text-xs sm:text-sm')}>
          <span className="sr-only">Antes </span>
          {currencyFormatter(price)}
        </s>
      )}
    </span>
  )
}

export default PriceTag
