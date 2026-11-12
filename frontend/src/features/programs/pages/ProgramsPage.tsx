import { Activity, ArrowRight, Baby, Bone, Dog, HeartHandshake, Lock, Salad, ShieldPlus, Smile, Stethoscope, type LucideIcon } from 'lucide-react'
import { Link } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useProgramSummary } from '../hooks'
import type { ProgramKey } from '../types'

const ICONS: Record<ProgramKey, LucideIcon> = {
  rabies: Dog, tb: Stethoscope, immunization: ShieldPlus, maternal: HeartHandshake, family_planning: Activity,
  child_health: Baby, nutrition: Salad, dental: Smile, rti_sti_hiv: Bone,
}

export function ProgramsPage() {
  const summary = useProgramSummary()

  return (
    <>
      <PageHeader title="Healthcare Program Monitoring" description="Enrollment and follow-up status of each MHO program. Open a program for charts by barangay and by month." />

      {summary.isLoading ? (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">{Array.from({ length: 9 }).map((_, i) => <Skeleton key={i} className="h-44" />)}</div>
      ) : (
        <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
          {summary.data?.map((p) => {
            const Icon = ICONS[p.program] ?? Activity
            return (
              <Link key={p.program} to={`/programs/${p.program}`} className="group rounded-xl focus-visible:ring-2 focus-visible:ring-ring">
                <Card className="h-full p-5 transition-colors group-hover:border-primary/40">
                  <div className="flex items-start justify-between gap-3">
                    <div className="flex items-center gap-3">
                      <span className="grid size-10 place-items-center rounded-lg bg-accent text-primary"><Icon className="size-5" aria-hidden /></span>
                      <div>
                        <p className="font-semibold">{p.label}</p>
                        {p.is_confidential && <p className="flex items-center gap-1 text-xs text-muted-foreground"><Lock className="size-3" /> Confidential: counts only</p>}
                      </div>
                    </div>
                    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5" aria-hidden />
                  </div>
                  <dl className="mt-4 grid grid-cols-2 gap-3">
                    <Stat label="Active enrollees" value={p.active} />
                    <Stat label="New this month" value={p.new_this_month} />
                    <Stat label="Follow-ups this week" value={p.follow_ups_this_week} />
                    <Stat label="Missed follow-ups" value={p.missed_follow_ups} warn={p.missed_follow_ups > 0} />
                  </dl>
                </Card>
              </Link>
            )
          })}
        </div>
      )}
    </>
  )
}

function Stat({ label, value, warn }: { label: string; value: number; warn?: boolean }) {
  return (
    <div>
      <dt className="text-xs text-muted-foreground">{label}</dt>
      <dd className={cn('text-xl font-semibold tabular-nums', warn && 'text-destructive')}>{formatNumber(value)}</dd>
    </div>
  )
}
