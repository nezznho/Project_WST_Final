import { cva, type VariantProps } from 'class-variance-authority'
import * as React from 'react'
import { cn } from '@/lib/utils'

const badgeVariants = cva(
  'inline-flex items-center gap-1 rounded-full border px-2 py-0.5 text-xs font-medium whitespace-nowrap',
  {
    variants: {
      variant: {
        default: 'border-transparent bg-primary text-primary-foreground',
        secondary: 'border-transparent bg-secondary text-secondary-foreground',
        outline: 'text-foreground',
        success: 'border-transparent bg-emerald-50 text-emerald-700 ring-1 ring-emerald-600/20',
        warning: 'border-transparent bg-amber-50 text-amber-800 ring-1 ring-amber-600/20',
        danger: 'border-transparent bg-red-50 text-red-700 ring-1 ring-red-600/20',
        info: 'border-transparent bg-sky-50 text-sky-700 ring-1 ring-sky-600/20',
        neutral: 'border-transparent bg-slate-100 text-slate-700 ring-1 ring-slate-500/15',
      },
    },
    defaultVariants: { variant: 'default' },
  },
)

export interface BadgeProps extends React.HTMLAttributes<HTMLSpanElement>, VariantProps<typeof badgeVariants> {}

function Badge({ className, variant, ...props }: BadgeProps) {
  return <span className={cn(badgeVariants({ variant }), className)} {...props} />
}

export { Badge, badgeVariants }
