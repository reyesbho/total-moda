import * as React from 'react'
import { createPortal } from 'react-dom'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'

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
 * Cierra con Escape, clic en el fondo o el botón X; bloquea el scroll del body mientras está abierto.
 */
function Sheet({ open, onOpenChange, title, side = 'left', className, closeOnMediaQuery, children }: SheetProps) {
  const panelRef = React.useRef<HTMLDivElement>(null)
  const titleId = React.useId()

  React.useEffect(() => {
    if (!open) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'
    panelRef.current?.focus()

    const handleKeyDown = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onOpenChange(false)
    }
    document.addEventListener('keydown', handleKeyDown)

    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      previouslyFocused?.focus()
    }
  }, [open, onOpenChange])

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
        className="absolute inset-0 bg-black/50 animate-in fade-in-0"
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
          'absolute inset-y-0 flex w-80 max-w-[85vw] flex-col bg-background shadow-xl outline-none',
          side === 'left' ? 'left-0 animate-in slide-in-from-left' : 'right-0 animate-in slide-in-from-right',
          className
        )}
      >
        <div className="flex h-16 items-center justify-between border-b px-4">
          <h2 id={titleId} className="text-base font-semibold">
            {title}
          </h2>
          <button
            type="button"
            onClick={() => onOpenChange(false)}
            className="rounded-md p-2 text-muted-foreground hover:bg-muted hover:text-foreground"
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
