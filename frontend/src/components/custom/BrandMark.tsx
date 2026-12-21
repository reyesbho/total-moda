import { cn } from '@/lib/utils'

interface BrandMarkProps {
  /** Muestra "TotalModa" junto al monograma. */
  withWordmark?: boolean
  size?: 'sm' | 'md'
  className?: string
}

/** Monograma de la marca en carmín + logotipo en Montserrat Alternates (identidad existente). */
export function BrandMark({ withWordmark = false, size = 'sm', className }: BrandMarkProps) {
  return (
    <span className={cn('inline-flex items-center gap-2.5', className)}>
      <span
        className={cn(
          'flex shrink-0 items-center justify-center rounded-md bg-brand font-montserrat font-bold text-brand-foreground',
          size === 'sm' ? 'size-7 text-[11px]' : 'size-9 text-[13px]'
        )}
        aria-hidden={withWordmark || undefined}
      >
        TM
      </span>
      {withWordmark && (
        <span
          className={cn(
            'truncate font-montserrat font-bold tracking-tight text-foreground',
            size === 'sm' ? 'text-[15px]' : 'text-lg'
          )}
        >
          TotalModa
        </span>
      )}
    </span>
  )
}
