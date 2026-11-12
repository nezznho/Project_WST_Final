import {
  AlertTriangle,
  CalendarCheck2,
  CheckCircle2,
  ChevronRight,
  ClipboardList,
  FileClock,
  FlaskConical,
  MessageSquareWarning,
  RefreshCw,
  UserCheck,
  UserRound,
  Users,
} from 'lucide-react'
import { useQueryClient } from '@tanstack/react-query'
import { Link } from 'react-router-dom'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card, CardHeader, CardTitle } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { useMe } from '@/features/auth/hooks'
import { formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { DashboardCharts } from '../components/DashboardCharts'
import { RecentActivity } from '../components/RecentActivity'
import { dashboardKeys, useDashboardCharts, useDashboardSummary, useRecentActivity } from '../hooks'

export function DashboardPage() {
  const { data: user } = useMe()
  const summary = useDashboardSummary()
  const charts = useDashboardCharts()
  const activity = useRecentActivity()
  const queryClient = useQueryClient()
  const s = summary.data

  const attention = s
    ? [
        { label: 'Pending patient verifications', value: s.attention.pending_verifications, icon: UserCheck, to: '/patients?registration_status=pending' },
        { label: 'Overdue document applications', value: s.attention.overdue_document_applications, icon: FileClock, to: '/documents?overdue=1' },
        { label: 'Unresolved complaints', value: s.attention.unresolved_complaints, icon: MessageSquareWarning, to: '/feedback?type=complaint' },
        { label: 'Overdue laboratory requests', value: s.attention.overdue_lab_requests, icon: FlaskConical, to: '/laboratory?overdue=1' },
      ]
    : []

  return (
    <>
      <PageHeader
        title={`Good day, ${user?.first_name ?? 'Administrator'}`}
        description={`Here is what's happening at MHO Bongabong today. Last sign-in: ${formatDateTime(user?.last_login_at)}`}
        actions={
          <Button variant="outline" size="sm" onClick={() => queryClient.invalidateQueries({ queryKey: dashboardKeys.all })} disabled={summary.isFetching}>
            <RefreshCw className={cn(summary.isFetching && 'animate-spin')} /> Refresh
          </Button>
        }
      />

      {summary.isError && (
        <p className="mb-4 rounded-lg border border-red-200 bg-red-50 px-4 py-3 text-sm text-red-800">Could not load the dashboard summary. Try refreshing.</p>
      )}

      <section aria-label="Key figures" className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
        <KpiCard label="Registered patients" value={s?.registered_patients} icon={UserRound} loading={summary.isLoading} hint={s ? `+${s.new_patients_this_month} this month` : undefined} to="/patients" />
        <KpiCard label="Active staff accounts" value={s?.active_staff} icon={Users} loading={summary.isLoading} to="/staff?status=active" />
        <KpiCard label="Appointments today" value={s?.appointments_today} icon={CalendarCheck2} loading={summary.isLoading} to="/appointments?view=calendar" />
        <KpiCard label="Consultations today" value={s?.consultations_today} icon={ClipboardList} loading={summary.isLoading} to="/consultations" />
        <KpiCard label="Pending document applications" value={s?.pending_document_applications} icon={FileClock} loading={summary.isLoading} to="/documents" />
        <KpiCard label="Completed services this month" value={s?.completed_services_this_month} icon={CheckCircle2} loading={summary.isLoading} hint="Appointments, documents and lab results" />
      </section>

      <div className="mt-4 grid gap-4 lg:grid-cols-3">
        <Card className="lg:col-span-1">
          <CardHeader className="pb-2">
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="size-4 text-warning" aria-hidden /> Needs attention
            </CardTitle>
          </CardHeader>
          <ul className="px-3 pb-3">
            {summary.isLoading
              ? Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="m-2 h-10" />)
              : attention.map((item) => (
                  <li key={item.label}>
                    <Link to={item.to} className="flex items-center gap-3 rounded-lg px-2 py-2.5 hover:bg-accent">
                      <item.icon className="size-4 text-muted-foreground" aria-hidden />
                      <span className="flex-1 text-sm">{item.label}</span>
                      <span className={cn('min-w-8 rounded-full px-2 py-0.5 text-center text-xs font-semibold tabular-nums',
                        item.value > 0 ? 'bg-amber-100 text-amber-900' : 'bg-emerald-50 text-emerald-700')}>
                        {item.value}
                      </span>
                      <ChevronRight className="size-4 text-muted-foreground" aria-hidden />
                    </Link>
                  </li>
                ))}
          </ul>
        </Card>
        <div className="lg:col-span-2">
          <RecentActivity items={activity.data} loading={activity.isLoading} />
        </div>
      </div>

      <section aria-label="Charts" className="mt-4">
        <DashboardCharts data={charts.data} loading={charts.isLoading} />
      </section>
    </>
  )
}
