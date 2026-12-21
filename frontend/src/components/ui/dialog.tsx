import * as React from 'react'
import { X } from 'lucide-react'
import { cn } from '@/lib/utils'
import { useModalBehavior } from '@/lib/use-modal-behavior'

/*
 * Diálogo modal propio (sin portal). Se renderiza dentro del árbol de React a propósito:
 * la hoja de impresión de etiquetas oculta #root con @media print, y eso también oculta
 * cualquier diálogo abierto (ver index.css). No moverlo a un portal en <body>.
 */

interface DialogContextValue {
  isOpen: boolean
  onClose: () => void
  titleId: string
  descriptionId: string
}

const DialogContext = React.createContext<DialogContextValue | null>(null)

function useDialogContext() {
  const ctx = React.useContext(DialogContext)
  if (!ctx) throw new Error('Dialog compound components must be used within <Dialog>')
  return ctx
}

interface DialogProps {
  open?: boolean
  onOpenChange?: (open: boolean) => void
  children: React.ReactNode
}

function Dialog({ open = false, onOpenChange, children }: DialogProps) {
  const onClose = React.useCallback(() => onOpenChange?.(false), [onOpenChange])
  const titleId = React.useId()
  const descriptionId = React.useId()
  return (
    <DialogContext.Provider value={{ isOpen: open, onClose, titleId, descriptionId }}>
      {children}
    </DialogContext.Provider>
  )
}

interface DialogTriggerProps {
  children: React.ReactElement
}

function DialogTrigger({ children }: DialogTriggerProps) {
  return children
}

interface DialogContentProps {
  children: React.ReactNode
  className?: string
  /** Muestra la X de cierre en la esquina (por defecto sí). */
  showClose?: boolean
}

function DialogContent({ children, className, showClose = true }: DialogContentProps) {
  const { isOpen, onClose, titleId, descriptionId } = useDialogContext()
  const panelRef = useModalBehavior<HTMLDivElement>(isOpen, onClose, { focusFirstField: true })

  if (!isOpen) return null

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center sm:items-center sm:p-4">
      <div
        className="absolute inset-0 bg-zinc-950/40 animate-in fade-in-0 duration-150"
        onClick={onClose}
        aria-hidden="true"
      />
      <div
        ref={panelRef}
        className={cn(
          'relative w-full max-w-md overflow-y-auto bg-card p-6 shadow-lg outline-none',
          // Móvil: hoja inferior a todo lo ancho; escritorio: tarjeta centrada
          'max-h-[92svh] rounded-t-2xl sm:max-h-[90vh] sm:rounded-xl sm:border',
          'animate-in fade-in-0 slide-in-from-bottom-4 duration-200 sm:zoom-in-95 sm:slide-in-from-bottom-0',
          className
        )}
        role="dialog"
        aria-modal="true"
        aria-labelledby={titleId}
        aria-describedby={descriptionId}
        tabIndex={-1}
      >
        {children}
        {showClose && (
          <button
            type="button"
            onClick={onClose}
            className="absolute right-3 top-3 rounded-md p-1.5 text-muted-foreground transition-colors hover:bg-muted hover:text-foreground focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
            aria-label="Cerrar"
          >
            <X className="size-4" />
          </button>
        )}
      </div>
    </div>
  )
}

function DialogHeader({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('flex flex-col gap-1.5 pr-8', className)}>
      {children}
    </div>
  )
}

function DialogTitle({ children, className }: { children: React.ReactNode; className?: string }) {
  const { titleId } = useDialogContext()
  return (
    <h2 id={titleId} className={cn('text-base font-semibold leading-6 tracking-tight', className)}>
      {children}
    </h2>
  )
}

function DialogDescription({ children, className }: { children: React.ReactNode; className?: string }) {
  const { descriptionId } = useDialogContext()
  return (
    <p id={descriptionId} className={cn('text-sm leading-relaxed text-muted-foreground', className)}>
      {children}
    </p>
  )
}

function DialogFooter({ children, className }: { children: React.ReactNode; className?: string }) {
  return (
    <div className={cn('mt-6 flex flex-col-reverse gap-2 sm:flex-row sm:justify-end', className)}>
      {children}
    </div>
  )
}

export {
  Dialog,
  DialogTrigger,
  DialogContent,
  DialogHeader,
  DialogTitle,
  DialogDescription,
  DialogFooter,
}
