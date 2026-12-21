interface FieldErrorProps {
  id?: string
  children?: React.ReactNode
}

/** Mensaje de validación bajo un campo; se anuncia a lectores de pantalla al aparecer. */
export function FieldError({ id, children }: FieldErrorProps) {
  if (!children) return null
  return (
    <p id={id} role="alert" className="text-[13px] text-destructive">
      {children}
    </p>
  )
}
