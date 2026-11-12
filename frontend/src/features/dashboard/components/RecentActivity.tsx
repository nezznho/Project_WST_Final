import { Activity, ArrowRight } from 'lucide-react'
import { Link } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatRelative } from '@/lib/format'
import { cn, humanize } from '@/lib/utils'
import type { AuditLogEntry } from '../types'

const ACTION_TONE: Record<string, string> = {
  login_failed: 'bg-red-500', locked: 'bg-red-500', deleted: 'bg-red-500', deactivated: 'bg-red-500', cancelled: 'bg-red-500',
  created: 'bg-emerald-500', verified: 'bg-emerald-500', reactivated: 'bg-emerald-500',
  exported: 'bg-sky-500', viewed: 'bg-sky-500',
}

export function RecentActivity({ items, loading }: { items: AuditLogEntry[] | undefined; loading: boolean }) {
  return (
    <Card className="flex flex-col">
      <CardHeader className="flex-row items-center justify-between pb-2">
        <CardTitle>Recent activity</CardTitle>
        <Link to="/audit" className="flex items-center gap-1 text-sm font-medium text-primary hover:underline">
          Audit trail <ArrowRight className="size-3.5" />
        </Link>
      </CardHeader>
      <div className="px-5 pb-5">
        {loading ? (
          <div className="space-y-3">
            {Array.from({ length: 6 }).map((_, i) => <Skeleton key={i} className="h-10" />)}
          </div>
        ) : !items?.length ? (
          <EmptyState icon={Activity} title="No activity yet" />
        ) : (
          <ol className="relative space-y-4 border-l pl-5">
            {items.map((item) => (
              <li key={item.id} className="relative">
                <span className={cn('absolute -left-[25px] top-1.5 size-2.5 rounded-full ring-4 ring-card', ACTION_TONE[item.action] ?? 'bg-slate-400')} aria-hidden />
                <p className="text-sm leading-snug">
                  <span className="font-medium">{item.user?.name ?? 'System'}</span>{' '}
                  <span className="text-muted-foreground">{item.description ?? `${humanize(item.action)} ${item.module}`}</span>
                </p>
                <p className="mt-0.5 text-xs text-muted-foreground">
                  {humanize(item.module)} · {formatRelative(item.created_at)}
                </p>
              </li>
            ))}
          </ol>
        )}
      </div>
    </Card>
  )
}
