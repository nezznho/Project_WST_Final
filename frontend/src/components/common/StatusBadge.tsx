import { Badge, type BadgeProps } from '@/components/ui/badge'
import { humanize } from '@/lib/utils'

type Tone = NonNullable<BadgeProps['variant']>

/** One place that decides the color of every status in HealthUP. */
const TONES: Record<string, Tone> = {
  // positive / finished
  active: 'success', verified: 'success', completed: 'success', released: 'success', approved: 'success',
  resolved: 'success', success: 'success', sent: 'success', live: 'success', available: 'success',
  // in progress / waiting
  pending: 'warning', processing: 'warning', for_approval: 'warning', rescheduled: 'warning', in_review: 'warning',
  sample_collected: 'warning', result_encoded: 'warning', scheduled: 'info', running: 'warning', queued: 'warning',
  ongoing: 'warning', due: 'warning',
  // informational
  new: 'info', requested: 'info', validated: 'info', referred: 'info', transferred: 'info',
  // negative
  suspended: 'danger', rejected: 'danger', cancelled: 'danger', no_show: 'danger', failed: 'danger',
  defaulted: 'danger', missed: 'danger', overdue: 'danger', locked: 'danger',
  // neutral
  inactive: 'neutral', dismissed: 'neutral', expired: 'neutral', draft: 'neutral', unavailable: 'neutral', logout: 'neutral',
}

const LABELS: Record<string, string> = { no_show: 'No-show', for_approval: 'For approval', in_review: 'In review' }

export function StatusBadge({ status, label, className }: { status: string; label?: string; className?: string }) {
  const tone = TONES[status] ?? 'neutral'
  return (
    <Badge variant={tone} className={className}>
      <span className="size-1.5 rounded-full bg-current opacity-70" aria-hidden />
      {label ?? LABELS[status] ?? humanize(status)}
    </Badge>
  )
}
