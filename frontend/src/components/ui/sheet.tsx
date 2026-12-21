import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useModalBehavior } from '@/lib/use-modal-behavior'

interface SheetProps {
  open: boolean
  onOpenChange: (open: boolean) => void
  title: string
  side?: 'left' | 'right'
  className?: string
  /** Media query a partir de la cual el panel deja de tener sentido (p. ej. '(min-width: 1024px)'); al cumplirse, se cierra solo. */
  closeOnMediaQuery?: string
  children: React.ReactNode
}

/**
 * Panel lateral (drawer) para navegación y filtros en pantallas pequeñas.
 * Cierra con Escape, clic en el fondo o el botón X; atrapa el foco y bloquea el scroll del body mientras está abierto.
 */
function Sheet({ open, onOpenChange, title, side = 'left', className, closeOnMediaQuery, children }: SheetProps) {
  const close = React.useCallback(() => onOpenChange(false), [onOpenChange])
  const panelRef = useModalBehavior<HTMLDivElement>(open, close)
  const titleId = React.useId()

  React.useEffect(() => {
    if (!open || !closeOnMediaQuery) return
    const mql = window.matchMedia(closeOnMediaQuery)
    if (mql.matches) {
      onOpenChange(false)
      return
    }
    const handleChange = (e: MediaQueryListEvent) => {
      if (e.matches) onOpenChange(false)
    }
    mql.addEventListener('change', handleChange)
    return () => mql.removeEventListener('change', handleChange)
  }, [open, closeOnMediaQuery, onOpenChange])

  if (!open) return null

  return createPortal(
    <div className="fixed inset-0 z-[60]">
      <div
        className="absolute inset-0 bg-zinc-950/40 animate-in fade-in-0"
        onClick={() => onOpenChange(false)}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        tabIndex={-1}
        className={cn(
          'absolute inset-y-0 flex w-80 max-w-[85vw] flex-col bg-background shadow-lg outline-none',
          side === 'left' ? 'left-0 animate-in slide-in-from-left' : 'right-0 animate-in slide-in-from-right',
          className
        )}
      >
        <div className="flex h-14 shrink-0 items-center justify-between border-b px-4">
          <h2 id={titleId} className="text-[15px] font-semibold tracking-tight">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="-mr-2 rounded-md p-2 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Cerrar"
          >
            <X className="h-5 w-5" />
          </button>
        </div>
        <div className="flex-1 overflow-y-auto p-4">{children}</div>
      </div>
    </div>,
    document.body
  )
}

export { Sheet }
