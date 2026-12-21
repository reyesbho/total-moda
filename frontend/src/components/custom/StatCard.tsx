import type { LucideIcon } from 'lucide-react'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { cn } from '@/lib/utils'

interface StatCardProps {
  label: string
  value: React.ReactNode
  icon?: LucideIcon
  /** Contexto bajo la cifra ("3 pendientes", "sin límite"…). */
  hint?: React.ReactNode
  /** Resalta la cifra (p. ej. saldo deudor). */
  tone?: 'default' | 'brand' | 'success' | 'destructive'
  loading?: boolean
  className?: string
}

const toneClasses: Record<NonNullable<StatCardProps['tone']>, string> = {
  default: 'text-foreground',
  brand: 'text-brand',
  success: 'text-success',
  destructive: 'text-destructive',
}

/** Indicador numérico: etiqueta, cifra y contexto. Sin decoración: la cifra es el contenido. */
export function StatCard({ label, value, icon: Icon, hint, tone = 'default', loading = false, className }: StatCardProps) {
  return (
    <Card className={cn('p-5', className)}>
      <div className="flex items-center justify-between gap-2">
        <p className="text-[13px] font-medium text-muted-foreground">{label}</p>
        {Icon && <Icon className="size-4 text-muted-foreground" strokeWidth={1.75} aria-hidden="true" />}
      </div>
      {loading ? (
        <Skeleton className="mt-3 h-8 w-28" />
      ) : (
        <p className={cn('mt-2 text-[28px] font-semibold leading-9 tracking-tight tabular-nums', toneClasses[tone])}>
          {value}
        </p>
      )}
      {hint && !loading && <p className="mt-1 text-[13px] text-muted-foreground">{hint}</p>}
    </Card>
  )
}
