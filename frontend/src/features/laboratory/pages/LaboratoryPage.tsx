import { AlertTriangle, ChevronRight, FlaskConical, Lock, Timer } from 'lucide-react'
import { useMemo } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { KpiCard } from '@/components/common/KpiCard'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/form-controls'
import { Skeleton } from '@/components/ui/skeleton'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime, formatNumber } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useLabRequests, useLabStats } from '../hooks'
import { LAB_STAGES, type LabRequest } from '../types'

export function LaboratoryPage() {
  const { params, setParams, reset } = useListParams({ sort: 'created_at', direction: 'desc' })
  const list = useLabRequests(params)
  const stats = useLabStats(params.from, params.to)
  const s = stats.data

  const columns = useMemo<Column<LabRequest>[]>(() => [
    { id: 'reference_no', header: 'Reference', enableSorting: true, cell: ({ row }) => <span className="font-mono text-[13px]">{row.original.reference_no}</span> },
    { id: 'test_type', header: 'Test', enableSorting: true, cell: ({ row }) => <span>{row.original.test_type}<span className="block font-mono text-xs text-muted-foreground">{row.original.patient_code}</span></span> },
    { id: 'created_at', header: 'Requested', enableSorting: true, cell: ({ row }) => <span>{formatDateTime(row.original.requested_at)}<span className="block text-xs text-muted-foreground">{row.original.requested_by}</span></span> },
    {
      id: 'progress', header: 'Pipeline', cell: ({ row }) => {
        const idx = LAB_STAGES.findIndex((st) => st.value === row.original.status)
        return (
          <ol className="flex gap-0.5" aria-label={`Stage ${idx + 1} of 6`}>
            {LAB_STAGES.map((st, i) => (
              <li key={st.value} title={`${st.label}: ${formatDateTime(row.original.stages[st.value])}`}
                className={cn('h-1.5 w-5 rounded-full', i <= idx ? (row.original.is_overdue ? 'bg-red-500' : 'bg-primary') : 'bg-muted')} />
            ))}
          </ol>
        )
      },
    },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <span className="flex flex-wrap gap-1"><StatusBadge status={row.original.status} />{row.original.is_overdue && <StatusBadge status="overdue" />}</span> },
    {
      id: 'tat', header: 'Turnaround', cell: ({ row: { original: r } }) => r.turnaround_hours !== null
        ? <span className="tabular-nums">{formatNumber(r.turnaround_hours, 1)} h</span>
        : <span className={cn('tabular-nums', r.is_overdue ? 'text-destructive' : 'text-muted-foreground')}>{formatNumber(r.age_hours, 1)} h so far</span>,
    },
  ], [])

  return (
    <>
      <PageHeader title="Laboratory Monitoring" description="Where every request is in the laboratory pipeline, and how long it takes." />
      <Alert variant="info" className="mb-4">
        <Lock />
        <AlertDescription>Result values are never sent to the admin portal. Only status, timestamps and turnaround time are shown.</AlertDescription>
      </Alert>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Requests" value={s?.total} icon={FlaskConical} loading={stats.isLoading} />
        <KpiCard label="Average turnaround" value={s?.average_turnaround_hours != null ? `${formatNumber(s.average_turnaround_hours, 1)} h` : '—'} icon={Timer} loading={stats.isLoading} hint={s ? `Target: ${s.target_hours} hours` : undefined} />
        <KpiCard label="Overdue (not released)" value={s?.overdue} icon={AlertTriangle} loading={stats.isLoading} hint={s ? `Older than ${s.target_hours} hours` : undefined} />
      </div>

      {/* Status pipeline board */}
      <Card className="mb-4 p-4">
        <h2 className="mb-3 text-sm font-semibold">Pipeline</h2>
        {stats.isLoading ? <Skeleton className="h-20" /> : (
          <ol className="grid grid-cols-2 gap-2 sm:grid-cols-3 lg:grid-cols-6">
            {LAB_STAGES.map((stage, i) => {
              const active = params.status === stage.value
              return (
                <li key={stage.value} className="flex items-center gap-1">
                  <button type="button" onClick={() => setParams({ status: active ? undefined : stage.value })} aria-pressed={active}
                    className={cn('flex-1 cursor-pointer rounded-lg border p-3 text-left transition-colors hover:border-primary/50', active ? 'border-primary bg-accent' : 'bg-card')}>
                    <span className="block text-xs text-muted-foreground">{i + 1}. {stage.label}</span>
                    <span className="text-2xl font-semibold tabular-nums">{formatNumber(s?.by_status[stage.value] ?? 0)}</span>
                  </button>
                  {i < LAB_STAGES.length - 1 && <ChevronRight className="hidden size-4 shrink-0 text-muted-foreground lg:block" aria-hidden />}
                </li>
              )
            })}
          </ol>
        )}
      </Card>

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Reference, test or Patient ID…" />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
        <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={LAB_STAGES} />
        <SelectFilter label="Test" value={params.test_type} onChange={(v) => setParams({ test_type: v })} options={(s?.by_test_type ?? []).map((t) => ({ value: t.test_type, label: t.test_type }))} />
        <label className="flex h-9 items-center gap-2 text-sm"><Checkbox checked={params.overdue === '1'} onChange={(e) => setParams({ overdue: e.target.checked ? 1 : undefined })} /> Overdue only</label>
      </FilterBar>

      <DataTable
        columns={columns}
        page={list.data}
        isLoading={list.isLoading}
        isFetching={list.isFetching}
        sort={params.sort}
        direction={params.direction as 'asc' | 'desc'}
        onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })}
        onPerPageChange={(per_page) => setParams({ per_page })}
        rowClassName={(r) => (r.is_overdue ? 'bg-red-50/60' : undefined)}
        empty={{ icon: FlaskConical, title: 'No laboratory requests found' }}
      />
    </>
  )
}
