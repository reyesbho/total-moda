import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Base común de los controles de formulario (Input, Select, Textarea): mismo borde,
 * foco con anillo de marca y estado inválido vía `aria-invalid`.
 */
export const controlClasses = cn(
  'w-full min-w-0 rounded-md border border-input bg-card text-sm text-foreground shadow-xs',
  'transition-[border-color,box-shadow] duration-150 outline-none',
  'placeholder:text-muted-foreground/80',
  'focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/20',
  'aria-invalid:border-destructive aria-invalid:focus-visible:ring-destructive/20',
  'disabled:cursor-not-allowed disabled:bg-muted disabled:opacity-60'
)

export type InputProps = React.InputHTMLAttributes<HTMLInputElement>

const Input = React.forwardRef<HTMLInputElement, InputProps>(
  ({ className, type, ...props }, ref) => {
    return (
      <input
        type={type}
        className={cn(
          controlClasses,
          'flex h-9 px-3 py-1',
          'file:mr-3 file:border-0 file:bg-transparent file:text-sm file:font-medium',
          className
        )}
        ref={ref}
        {...props}
      />
    )
  }
)
Input.displayName = 'Input'

export { Input }
