import * as React from 'react'
import { cn } from '@/lib/utils'
import { controlClasses } from '@/components/ui/input'

export type TextareaProps = React.TextareaHTMLAttributes<HTMLTextAreaElement>

const Textarea = React.forwardRef<HTMLTextAreaElement, TextareaProps>(
  ({ className, ...props }, ref) => {
    return (
      <textarea
        className={cn(controlClasses, 'flex min-h-20 px-3 py-2 leading-relaxed', className)}
        ref={ref}
        {...props}
      />
    )
  }
)
Textarea.displayName = 'Textarea'

export { Textarea }
