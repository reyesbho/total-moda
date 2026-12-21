import type { LucideIcon } from 'lucide-react'
import { cn } from '@/lib/utils'

interface EmptyStateProps {
  icon?: LucideIcon
  title: string
  description?: React.ReactNode
  /** Acción que resuelve el vacío: crear el primer registro, limpiar filtros, reintentar… */
  action?: React.ReactNode
  tone?: 'default' | 'error'
  className?: string
}

/** Estado vacío o de error de una lista: dice qué pasa y qué hacer a continuación. */
export function EmptyState({ icon: Icon, title, description, action, tone = 'default', className }: EmptyStateProps) {
  return (
    <div
      className={cn('flex flex-col items-center justify-center px-6 py-12 text-center', className)}
      role={tone === 'error' ? 'alert' : undefined}
    >
      {Icon && (
        <div
          className={cn(
            'mb-4 flex size-11 items-center justify-center rounded-full',
            tone === 'error' ? 'bg-destructive-soft text-destructive' : 'bg-muted text-muted-foreground'
          )}
        >
          <Icon className="size-5" strokeWidth={1.75} aria-hidden="true" />
        </div>
      )}
      <p className="text-sm font-medium text-foreground">{title}</p>
      {description && <p className="mt-1 max-w-sm text-sm text-muted-foreground">{description}</p>}
      {action && <div className="mt-5 flex flex-wrap justify-center gap-2">{action}</div>}
    </div>
  )
}
