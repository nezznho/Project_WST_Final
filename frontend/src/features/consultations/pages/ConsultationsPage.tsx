import { ClipboardList, Lock } from 'lucide-react'
import { useMemo } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { AXIS, BAR_RADIUS, ChartTooltip, GRID, HBAR_RADIUS, SERIES, shortDate } from '@/components/charts/chart-theme'
import { ChartCard } from '@/components/common/ChartCard'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { KpiCard } from '@/components/common/KpiCard'
import { ConfidentialTag } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { useDepartments } from '@/features/roles/hooks'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/format'
import { humanize } from '@/lib/utils'
import { useConsultationStats, useConsultations } from '../hooks'
import type { ConsultationRow } from '../types'

export function ConsultationsPage() {
  const { params, setParams, reset } = useListParams({ sort: 'consultation_date', direction: 'desc' })
  const list = useConsultations(params)
  const stats = useConsultationStats(params.from, params.to)
  const departments = useDepartments()
  const s = stats.data

  const columns = useMemo<Column<ConsultationRow>[]>(() => [
    { id: 'consultation_date', header: 'Date and time', enableSorting: true, cell: ({ row }) => formatDateTime(row.original.consultation_date) },
    { id: 'department', header: 'Department', cell: ({ row }) => row.original.department },
    { id: 'patient', header: 'Patient ID', cell: ({ row }) => row.original.is_confidential ? <ConfidentialTag /> : <span className="font-mono text-[13px]">{row.original.patient_code}</span> },
    { id: 'staff', header: 'Attending staff', cell: ({ row }) => row.original.attending_staff ?? <span className="text-muted-foreground">—</span> },
    { id: 'source', header: 'Source', cell: ({ row }) => humanize(row.original.source) },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ], [])

  return (
    <>
      <PageHeader title="Consultation Monitoring" description="Consultation activity per department. Defaults to the last 30 days for the charts." />
      <Alert variant="info" className="mb-4">
        <Lock />
        <AlertDescription>Chief complaints, diagnoses and clinical notes are never shown here. Confidential records (TB-DOTS, RTI/STI/HIV, medico-legal) show only "Confidential record".</AlertDescription>
      </Alert>

      <div className="mb-4 grid gap-4 sm:grid-cols-3">
        <KpiCard label="Consultations in period" value={s?.total} icon={ClipboardList} loading={stats.isLoading} />
        <KpiCard label="Completed" value={s?.by_status.completed ?? 0} icon={ClipboardList} loading={stats.isLoading} />
        <KpiCard label="Confidential records" value={s?.confidential} icon={Lock} loading={stats.isLoading} hint="Counted, details hidden" />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Consultations per day" description={s ? `${s.from} to ${s.to}` : undefined} loading={stats.isLoading} empty={!s?.total}
          table={{ columns: [{ key: 'date', label: 'Date' }, { key: 'total', label: 'Consultations' }], rows: s?.per_day ?? [] }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s?.per_day} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barCategoryGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="date" tickFormatter={shortDate} {...AXIS} minTickGap={24} />
              <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
              <Tooltip content={<ChartTooltip labelFormatter={shortDate} />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
              <Bar dataKey="total" name="Consultations" fill={SERIES[0]} radius={BAR_RADIUS} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="By department" loading={stats.isLoading} empty={!s?.per_department.length}
          table={{ columns: [{ key: 'department', label: 'Department' }, { key: 'total', label: 'Consultations' }], rows: s?.per_department ?? [] }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s?.per_department} layout="vertical" margin={{ top: 0, right: 16, left: 8, bottom: 0 }} barCategoryGap={4}>
              <CartesianGrid {...GRID} horizontal={false} vertical />
              <XAxis type="number" allowDecimals={false} {...AXIS} />
              <YAxis type="category" dataKey="department" width={120} {...AXIS} axisLine={false} interval={0} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
              <Bar dataKey="total" name="Consultations" fill={SERIES[0]} radius={HBAR_RADIUS} maxBarSize={16} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Patient ID…" />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
        <SelectFilter label="Department" value={params.department_id} onChange={(v) => setParams({ department_id: v })} options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))} />
        <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={['ongoing', 'completed', 'referred'].map((x) => ({ value: x, label: humanize(x) }))} />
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
        empty={{ icon: ClipboardList, title: 'No consultations found' }}
      />
    </>
  )
}
