import * as React from 'react'
import { Search } from 'lucide-react'
import { Input, type InputProps } from '@/components/ui/input'
import { cn } from '@/lib/utils'

interface SearchInputProps extends InputProps {
  containerClassName?: string
}

/** Campo de búsqueda con icono. Requiere `aria-label` (o una etiqueta visible). */
export const SearchInput = React.forwardRef<HTMLInputElement, SearchInputProps>(
  ({ containerClassName, className, type = 'search', ...props }, ref) => (
    <div className={cn('relative w-full', containerClassName)}>
      <Search
        className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground"
        aria-hidden="true"
      />
      <Input ref={ref} type={type} className={cn('pl-9', className)} {...props} />
    </div>
  )
)
SearchInput.displayName = 'SearchInput'
