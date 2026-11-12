import { Plus } from 'lucide-react'
import { cn } from '@/lib/utils'

/** HealthUP logo + MHO Bongabong label used in the sidebar and login page. */
export function BrandMark({ compact = false, className }: { compact?: boolean; className?: string }) {
  return (
    <div className={cn('flex items-center gap-3', className)}>
      <span className="grid size-9 shrink-0 place-items-center rounded-lg bg-primary text-primary-foreground shadow-sm">
        <Plus className="size-5" strokeWidth={3} aria-hidden />
      </span>
      {!compact && (
        <span className="min-w-0 leading-tight">
          <span className="block text-base font-bold tracking-tight">
            Health<span className="text-primary">UP</span>
          </span>
          <span className="block truncate text-xs text-muted-foreground">MHO Bongabong</span>
        </span>
      )}
    </div>
  )
}
