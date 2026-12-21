import { ArrowLeft } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Button } from '@/components/ui/button'
import { cn } from '@/lib/utils'

interface PageHeaderProps {
  title: React.ReactNode
  /** Una línea que explica la pantalla o da contexto (fecha, totales…). */
  description?: React.ReactNode
  /** Acciones principales, alineadas a la derecha (abajo en móvil). */
  actions?: React.ReactNode
  /** Elemento junto al título, p. ej. un Badge de estado. */
  badge?: React.ReactNode
  /** Muestra "volver": a una ruta concreta o al historial si se pasa `onBack`. */
  backTo?: string
  onBack?: () => void
  backLabel?: string
  className?: string
}

/** Encabezado estándar de las pantallas del panel: un solo h1 por página. */
export function PageHeader({
  title,
  description,
  actions,
  badge,
  backTo,
  onBack,
  backLabel = 'Volver',
  className,
}: PageHeaderProps) {
  const hasBack = Boolean(backTo || onBack)

  return (
    <header className={cn('mb-6 flex flex-col gap-4 sm:flex-row sm:items-end sm:justify-between', className)}>
      <div className="flex min-w-0 items-start gap-3">
        {hasBack &&
          (backTo ? (
            <Button variant="outline" size="icon-sm" className="mt-0.5" asChild>
              <Link to={backTo} aria-label={backLabel}>
                <ArrowLeft />
              </Link>
            </Button>
          ) : (
            <Button variant="outline" size="icon-sm" className="mt-0.5" onClick={onBack} aria-label={backLabel}>
              <ArrowLeft />
            </Button>
          ))}
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            <h1 className="text-[22px] font-semibold leading-8 tracking-tight text-foreground">{title}</h1>
            {badge}
          </div>
          {description && <p className="mt-0.5 text-sm text-muted-foreground">{description}</p>}
        </div>
      </div>
      {actions && <div className="flex shrink-0 flex-wrap items-center gap-2">{actions}</div>}
    </header>
  )
}
