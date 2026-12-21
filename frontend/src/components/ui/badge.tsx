import * as React from 'react'
import { cva, type VariantProps } from 'class-variance-authority'
import { cn } from '@/lib/utils'

/**
 * Etiqueta de estado. Las variantes semánticas (success, warning, info, destructive)
 * usan fondo suave + texto oscuro del mismo tono: contraste AA y legible en tablas.
 * `dot` antepone un punto de color para escanear columnas de estado rápidamente.
 */
const badgeVariants = cva(
  'inline-flex w-fit shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-2 py-0.5 text-xs font-medium ring-1 ring-inset',
  {
    variants: {
      variant: {
        default: 'bg-primary text-primary-foreground ring-transparent',
        secondary: 'bg-muted text-muted-foreground ring-border',
        outline: 'bg-transparent text-foreground ring-border',
        brand: 'bg-brand-soft text-brand ring-brand/15',
        success: 'bg-success-soft text-success ring-success/15',
        warning: 'bg-warning-soft text-warning ring-warning/20',
        info: 'bg-info-soft text-info ring-info/15',
        destructive: 'bg-destructive-soft text-destructive ring-destructive/15',
      },
    },
    defaultVariants: {
      variant: 'default',
    },
  }
)

export type BadgeVariant = NonNullable<VariantProps<typeof badgeVariants>['variant']>

export interface BadgeProps
  extends React.HTMLAttributes<HTMLSpanElement>,
    VariantProps<typeof badgeVariants> {
  dot?: boolean
}

function Badge({ className, variant, dot = false, children, ...props }: BadgeProps) {
  return (
    <span className={cn(badgeVariants({ variant }), className)} {...props}>
      {dot && <span className="size-1.5 rounded-full bg-current" aria-hidden="true" />}
      {children}
    </span>
  )
}

export { Badge, badgeVariants }
