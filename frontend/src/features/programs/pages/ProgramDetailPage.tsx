import { ArrowLeft, Lock, Users } from 'lucide-react'
import { useMemo } from 'react'
import { Link, useParams } from 'react-router-dom'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, BAR_RADIUS, ChartTooltip, GRID, HBAR_RADIUS, SERIES } from '@/components/charts/chart-theme'
import { ChartCard } from '@/components/common/ChartCard'
import { DataTable, type Column } from '@/components/common/DataTable'
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { MaskedText } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useBarangays } from '@/features/patients/hooks'
import { useListParams } from '@/hooks/useListParams'
import { formatDate, formatNumber } from '@/lib/format'
import { humanize } from '@/lib/utils'
import { useProgramRecords, useProgramStats } from '../hooks'
import type { ProgramRecordRow } from '../types'

export function ProgramDetailPage() {
  const program = useParams().program ?? ''
  const { params, setParams, reset } = useListParams({ sort: 'enrolled_at', direction: 'desc' })
  const stats = useProgramStats(program)
  const records = useProgramRecords(program, params)
  const barangays = useBarangays()
  const s = stats.data
  const confidential = s?.is_confidential || (records.data && records.data.confidential)

  const columns = useMemo<Column<ProgramRecordRow>[]>(() => [
    { id: 'patient', header: 'Patient', cell: ({ row }) => <span><span className="font-mono text-[13px]">{row.original.patient_code}</span><span className="block"><MaskedText value={row.original.masked_name} className="text-xs" /></span></span> },
    { id: 'barangay', header: 'Barangay', cell: ({ row }) => row.original.barangay },
    { id: 'enrolled_at', header: 'Enrolled', enableSorting: true, cell: ({ row }) => formatDate(row.original.enrolled_at) },
    { id: 'next_follow_up', header: 'Next follow-up', enableSorting: true, cell: ({ row }) => (
      <span className="flex items-center gap-2">{formatDate(row.original.next_follow_up)}{row.original.follow_up_state && row.original.follow_up_state !== 'scheduled' && <StatusBadge status={row.original.follow_up_state} />}</span>
    ) },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ], [])

  const statusRows = Object.entries(s?.by_status ?? {}).map(([status, total]) => ({ status: humanize(status), total }))

  return (
    <>
      <PageHeader
        title={s?.label ?? 'Program'}
        description={s ? `${formatNumber(s.total)} enrollments · ${formatNumber(s.missed_follow_ups)} missed follow-ups` : undefined}
        actions={<Button asChild variant="outline"><Link to="/programs"><ArrowLeft /> All programs</Link></Button>}
      />

      {confidential && (
        <Alert variant="warning" className="mb-4">
          <Lock />
          <div>
            <AlertTitle>Confidential program</AlertTitle>
            <AlertDescription>Individual records are not available to administrators. Only aggregate counts are shown, and no barangay breakdown (small counts could identify people).</AlertDescription>
          </div>
        </Alert>
      )}

      <div className="mb-4 grid gap-4 lg:grid-cols-3">
        <ChartCard className={confidential ? 'lg:col-span-2' : ''} title="Enrollments by month" description="Last 6 months" loading={stats.isLoading} empty={!s?.total}
          table={{ columns: [{ key: 'label', label: 'Month' }, { key: 'total', label: 'Enrollments' }], rows: s?.enrollments_by_month ?? [] }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s?.enrollments_by_month} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="label" {...AXIS} tickFormatter={(l: string) => l.split(' ')[0]} />
              <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
              <Bar dataKey="total" name="Enrollments" fill={SERIES[0]} radius={BAR_RADIUS} maxBarSize={36} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>

        {!confidential && (
          <ChartCard title="By barangay" description="Top 12" loading={stats.isLoading} empty={!s?.by_barangay?.length}
            table={{ columns: [{ key: 'barangay', label: 'Barangay' }, { key: 'total', label: 'Enrollees' }], rows: s?.by_barangay ?? [] }}>
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={s?.by_barangay} layout="vertical" margin={{ top: 0, right: 16, left: 0, bottom: 0 }} barCategoryGap={3}>
                <CartesianGrid {...GRID} horizontal={false} vertical />
                <XAxis type="number" allowDecimals={false} {...AXIS} />
                <YAxis type="category" dataKey="barangay" width={96} {...AXIS} axisLine={false} interval={0} />
                <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
                <Bar dataKey="total" name="Enrollees" fill={SERIES[0]} radius={HBAR_RADIUS} maxBarSize={14} />
              </BarChart>
            </ResponsiveContainer>
          </ChartCard>
        )}

        <Card className="p-5">
          <h3 className="mb-3 font-semibold">By status</h3>
          <ul className="space-y-2">
            {statusRows.map((r) => (
              <li key={r.status} className="flex items-center justify-between text-sm">
                <StatusBadge status={r.status.toLowerCase()} label={r.status} />
                <span className="font-semibold tabular-nums">{formatNumber(r.total)}</span>
              </li>
            ))}
          </ul>
        </Card>
      </div>

      {!confidential && (
        <>
          <FilterBar onReset={reset}>
            <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Patient ID…" />
            <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={['active', 'completed', 'defaulted', 'transferred'].map((x) => ({ value: x, label: humanize(x) }))} />
            <SelectFilter label="Follow-up" value={params.follow_up} onChange={(v) => setParams({ follow_up: v })} options={[{ value: 'missed', label: 'Missed' }, { value: 'due', label: 'Due within 7 days' }]} />
            <SelectFilter label="Barangay" value={params.barangay} onChange={(v) => setParams({ barangay: v })} options={(barangays.data ?? []).map((b) => ({ value: b, label: b }))} />
          </FilterBar>
          <DataTable
            columns={columns}
            page={records.data && !records.data.confidential ? records.data : undefined}
            isLoading={records.isLoading}
            isFetching={records.isFetching}
            sort={params.sort}
            direction={params.direction as 'asc' | 'desc'}
            onSortChange={(sort, direction) => setParams({ sort, direction })}
            onPageChange={(page) => setParams({ page })}
            onPerPageChange={(per_page) => setParams({ per_page })}
            empty={{ icon: Users, title: 'No enrollees match the filters' }}
          />
        </>
      )}
    </>
  )
}
