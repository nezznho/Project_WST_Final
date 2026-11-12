import * as React from 'react'
import { cn } from '@/lib/utils'

/**
 * Native <select>, <textarea> and checkbox styled like the other inputs.
 * Native controls are accessible and work well with React Hook Form's register().
 */
const Select = React.forwardRef<HTMLSelectElement, React.ComponentProps<'select'>>(({ className, children, ...props }, ref) => (
  <select
    ref={ref}
    className={cn(
      'h-9 w-full cursor-pointer rounded-md border border-input bg-card px-2.5 text-sm shadow-xs',
      'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
      className,
    )}
    {...props}
  >
    {children}
  </select>
))
Select.displayName = 'Select'

const Textarea = React.forwardRef<HTMLTextAreaElement, React.ComponentProps<'textarea'>>(({ className, ...props }, ref) => (
  <textarea
    ref={ref}
    className={cn(
      'flex min-h-20 w-full rounded-md border border-input bg-card px-3 py-2 text-sm shadow-xs placeholder:text-muted-foreground',
      'focus-visible:border-ring focus-visible:ring-2 focus-visible:ring-ring/30 disabled:cursor-not-allowed disabled:opacity-50 aria-invalid:border-destructive',
      className,
    )}
    {...props}
  />
))
Textarea.displayName = 'Textarea'

const Checkbox = React.forwardRef<HTMLInputElement, Omit<React.ComponentProps<'input'>, 'type'>>(({ className, ...props }, ref) => (
  <input ref={ref} type="checkbox" className={cn('size-4 cursor-pointer rounded border-input accent-[hsl(var(--primary))] disabled:cursor-not-allowed', className)} {...props} />
))
Checkbox.displayName = 'Checkbox'

export { Checkbox, Select, Textarea }
