import * as React from 'react'
import { ChevronDown } from 'lucide-react'
import { cn } from '@/lib/utils'
import { controlClasses } from '@/components/ui/input'

export interface SelectProps extends React.SelectHTMLAttributes<HTMLSelectElement> {
  /** Clases del contenedor (ancho/posición); `className` se aplica al <select>. */
  containerClassName?: string
}

/**
 * <select> nativo con el estilo del sistema: conserva el teclado, la accesibilidad y el
 * selector del sistema operativo en móvil. La flecha es decorativa.
 */
const Select = React.forwardRef<HTMLSelectElement, SelectProps>(
  ({ className, containerClassName, children, ...props }, ref) => {
    return (
      <div className={cn('relative w-full', containerClassName)}>
        <select
          className={cn(controlClasses, 'flex h-9 cursor-pointer appearance-none py-1 pl-3 pr-9', className)}
          ref={ref}
          {...props}
        >
          {children}
        </select>
        <ChevronDown
          className="pointer-events-none absolute right-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
          aria-hidden="true"
        />
      </div>
    )
  }
)
Select.displayName = 'Select'

export type SelectItemProps = React.OptionHTMLAttributes<HTMLOptionElement>

const SelectItem = React.forwardRef<HTMLOptionElement, SelectItemProps>(
  ({ children, ...props }, ref) => {
    return (
      <option ref={ref} {...props}>
        {children}
      </option>
    )
  }
)
SelectItem.displayName = 'SelectItem'

export { Select, SelectItem }
