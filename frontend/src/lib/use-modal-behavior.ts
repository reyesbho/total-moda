import { useEffect, useRef } from 'react'

const FOCUSABLE =
  'a[href], area[href], button:not([disabled]), input:not([disabled]):not([type="hidden"]), select:not([disabled]), textarea:not([disabled]), [tabindex]:not([tabindex="-1"])'

/**
 * Comportamiento accesible de una capa modal (Dialog, Sheet) mientras `open` es true:
 * - mueve el foco al elemento con `data-autofocus`, al primer campo (si `focusFirstField`)
 *   o al propio panel, y lo devuelve al cerrar;
 * - mantiene Tab / Shift+Tab dentro del panel;
 * - Escape cierra;
 * - bloquea el scroll del body.
 */
export function useModalBehavior<T extends HTMLElement>(
  open: boolean,
  onClose: () => void,
  { focusFirstField = false }: { focusFirstField?: boolean } = {}
) {
  const panelRef = useRef<T>(null)
  // onClose suele ser una función nueva en cada render: se lee desde una ref para no
  // reiniciar el efecto (y robar el foco) cada vez que el padre se vuelve a renderizar.
  const onCloseRef = useRef(onClose)
  useEffect(() => {
    onCloseRef.current = onClose
  })

  useEffect(() => {
    if (!open) return
    const panel = panelRef.current
    if (!panel) return

    const previouslyFocused = document.activeElement as HTMLElement | null
    const previousOverflow = document.body.style.overflow
    document.body.style.overflow = 'hidden'

    // Respeta un autoFocus explícito dentro del panel (p. ej. el campo principal)
    if (!panel.contains(document.activeElement)) {
      const preferred = panel.querySelector<HTMLElement>('[data-autofocus]')
      const firstField = focusFirstField
        ? panel.querySelector<HTMLElement>('input:not([disabled]):not([type="hidden"]), textarea:not([disabled]), select:not([disabled])')
        : null
      ;(preferred ?? firstField ?? panel).focus()
    }

    function handleKeyDown(e: KeyboardEvent) {
      if (e.key === 'Escape') {
        e.stopPropagation()
        onCloseRef.current()
        return
      }
      if (e.key !== 'Tab' || !panel) return
      const focusables = Array.from(panel.querySelectorAll<HTMLElement>(FOCUSABLE)).filter(
        (el) => el.offsetParent !== null || el === document.activeElement
      )
      if (focusables.length === 0) {
        e.preventDefault()
        panel.focus()
        return
      }
      const first = focusables[0]
      const last = focusables[focusables.length - 1]
      if (e.shiftKey && (document.activeElement === first || document.activeElement === panel)) {
        e.preventDefault()
        last.focus()
      } else if (!e.shiftKey && document.activeElement === last) {
        e.preventDefault()
        first.focus()
      }
    }

    document.addEventListener('keydown', handleKeyDown)
    return () => {
      document.removeEventListener('keydown', handleKeyDown)
      document.body.style.overflow = previousOverflow
      // Si el elemento de origen ya no existe (p. ej. la fila se eliminó) no hay a dónde volver
      if (previouslyFocused?.isConnected) previouslyFocused.focus()
    }
    // focusFirstField es una opción fija del componente, no cambia entre renders
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [open])

  return panelRef
}
