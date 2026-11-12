import type { LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'

interface KpiCardProps {
  label: string
  value: number | string | null | undefined
  icon: LucideIcon
  hint?: string
  loading?: boolean
  /** Make the whole card a link to the related module */
  to?: string
}

/** A single headline number (no chart needed for one value). */
export function KpiCard({ label, value, icon: Icon, hint, loading, to }: KpiCardProps) {
  const body = (
    <Card className={cn('flex h-full items-start gap-4 p-5', to && 'transition-colors hover:border-primary/40 hover:bg-accent/30')}>
      <span className="grid size-10 shrink-0 place-items-center rounded-lg bg-accent text-primary">
        <Icon className="size-5" aria-hidden />
      </span>
      <div className="min-w-0">
        <p className="text-sm text-muted-foreground">{label}</p>
        {loading ? (
          <Skeleton className="mt-1.5 h-7 w-16" />
        ) : (
          <p className="mt-0.5 text-2xl font-semibold tabular-nums tracking-tight">{typeof value === 'number' ? formatNumber(value) : (value ?? '—')}</p>
        )}
        {hint && <p className="mt-0.5 text-xs text-muted-foreground">{hint}</p>}
      </div>
    </Card>
  )

  return to ? (
    <Link to={to} className="block rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
      {body}
    </Link>
  ) : (
    body
  )
}
