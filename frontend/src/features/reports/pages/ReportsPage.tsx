import { BarChart3, FileDown, FileSpreadsheet, FileText, Loader2 } from 'lucide-react'
import { Bar, BarChart, CartesianGrid, Line, LineChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { AXIS, BAR_RADIUS, ChartLegend, ChartTooltip, GRID, SERIES, shortDate } from '@/components/charts/chart-theme'
import { ChartCard } from '@/components/common/ChartCard'
import { EmptyState } from '@/components/common/EmptyState'
import { DateRangeFilter, FilterBar, SelectFilter } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { useDepartments } from '@/features/roles/hooks'
import { useListParams } from '@/hooks/useListParams'
import { daysAgo, formatDate, formatDateTime, isoDate } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { cn } from '@/lib/utils'
import { useExportReport, useReport, useReportTypes } from '../hooks'
import type { ExportFormat, Report } from '../types'

const DEPARTMENT_AWARE = ['service-utilization', 'appointments', 'document-applications', 'program-summary', 'feedback-summary']

export function ReportsPage() {
  const { params, setParams } = useListParams({ type: 'service-utilization', from: daysAgo(29), to: isoDate(new Date()) })
  const types = useReportTypes()
  const filters = { from: params.from, to: params.to, department: DEPARTMENT_AWARE.includes(params.type) ? params.department : undefined }
  const report = useReport(params.type, filters)
  const departments = useDepartments()
  const exporter = useExportReport()

  const exportAs = (format: ExportFormat) =>
    exporter.mutate({ type: params.type, format, filters }, {
      onSuccess: () => toast.success(`Report exported as ${format.toUpperCase()}. The export was recorded in the audit trail.`),
      onError: (e) => toast.error(getErrorMessage(e, 'Export failed.')),
    })

  const r = report.data

  return (
    <>
      <PageHeader
        title="Reports and Analytics"
        description="Operational reports with charts and tables. Exports carry the MHO Bongabong header from System Settings."
        actions={
          <RequirePermission permission="reports.export">
            {(['pdf', 'xlsx', 'csv'] as ExportFormat[]).map((f) => (
              <Button key={f} variant="outline" size="sm" onClick={() => exportAs(f)} disabled={exporter.isPending || !r}>
                {exporter.isPending && exporter.variables?.format === f ? <Loader2 className="animate-spin" /> : f === 'pdf' ? <FileText /> : f === 'xlsx' ? <FileSpreadsheet /> : <FileDown />}
                {f.toUpperCase()}
              </Button>
            ))}
          </RequirePermission>
        }
      />

      <div className="grid gap-4 lg:grid-cols-[16rem_1fr]">
        <Card className="h-fit p-2">
          <p className="px-2 py-1.5 text-xs font-semibold uppercase tracking-wide text-muted-foreground">Report</p>
          <ul>
            {types.data?.map((t) => (
              <li key={t.type}>
                <button type="button" onClick={() => setParams({ type: t.type })}
                  className={cn('flex w-full cursor-pointer items-center gap-2 rounded-md px-2 py-2 text-left text-sm hover:bg-accent', params.type === t.type && 'bg-accent font-medium text-accent-foreground')}>
                  <BarChart3 className="size-4 shrink-0 text-primary" aria-hidden /> {t.label}
                </button>
              </li>
            ))}
          </ul>
        </Card>

        <div className="min-w-0 space-y-4">
          <FilterBar className="mb-0">
            <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
            {DEPARTMENT_AWARE.includes(params.type) && (
              <SelectFilter label="Department" value={params.department} onChange={(v) => setParams({ department: v })} options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))} allLabel="All departments" />
            )}
            {[['7 days', 6], ['30 days', 29], ['90 days', 89], ['6 months', 182]].map(([label, n]) => (
              <Button key={label} variant="ghost" size="sm" className="h-9" onClick={() => setParams({ from: daysAgo(n as number), to: isoDate(new Date()) })}>Last {label}</Button>
            ))}
          </FilterBar>

          {report.isLoading ? <Skeleton className="h-[30rem]" /> : report.isError || !r ? (
            <Card><EmptyState title="Could not generate the report" description={getErrorMessage(report.error)} /></Card>
          ) : (
            <ReportPreview report={r} fetching={report.isFetching} />
          )}
        </div>
      </div>
    </>
  )
}

function ReportPreview({ report: r, fetching }: { report: Report; fetching: boolean }) {
  const isDate = r.chart.x === 'date'
  const many = r.chart.data.length > 8 && !isDate
  const legend = r.chart.series.length > 1 ? r.chart.series.map((s, i) => ({ label: s.label, color: SERIES[i] })) : null

  return (
    <div className={cn('space-y-4 transition-opacity', fetching && 'opacity-60')}>
      <Card className="p-5">
        <h2 className="text-lg font-semibold">{r.title}</h2>
        <p className="text-sm text-muted-foreground">{r.description}</p>
        <p className="mt-1 text-xs text-muted-foreground">{formatDate(r.period.from)} to {formatDate(r.period.to)} · generated {formatDateTime(r.generated_at)}</p>
        <dl className="mt-4 grid gap-3 sm:grid-cols-2 xl:grid-cols-4">
          {r.summary.map((s) => (
            <div key={s.label} className="rounded-lg border p-3">
              <dt className="text-xs text-muted-foreground">{s.label}</dt>
              <dd className="text-2xl font-semibold tabular-nums">{typeof s.value === 'number' ? s.value.toLocaleString('en-PH') : s.value}</dd>
            </div>
          ))}
        </dl>
      </Card>

      <ChartCard title="Chart" loading={false} empty={r.chart.data.length === 0} height={320}>
        {legend && <ChartLegend items={legend} />}
        <ResponsiveContainer width="100%" height={legend ? '90%' : '100%'}>
          {r.chart.type === 'line' ? (
            <LineChart data={r.chart.data} margin={{ top: 8, right: 8, left: -12, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey={r.chart.x} {...AXIS} tickFormatter={isDate ? shortDate : undefined} minTickGap={24} />
              <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
              <Tooltip content={<ChartTooltip labelFormatter={isDate ? shortDate : undefined} />} />
              {r.chart.series.map((s, i) => <Line key={s.key} type="monotone" dataKey={s.key} name={s.label} stroke={SERIES[i]} strokeWidth={2} dot={false} activeDot={{ r: 4, stroke: '#fff', strokeWidth: 2 }} />)}
            </LineChart>
          ) : (
            <BarChart data={r.chart.data} margin={{ top: 8, right: 8, left: -12, bottom: many ? 48 : 0 }} barGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey={r.chart.x} {...AXIS} interval={0} angle={many ? -30 : 0} textAnchor={many ? 'end' : 'middle'} height={many ? 70 : 30}
                tickFormatter={(v: string) => (String(v).length > 18 ? String(v).slice(0, 17) + '…' : v)} />
              <YAxis {...AXIS} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
              {r.chart.series.map((s, i) => <Bar key={s.key} dataKey={s.key} name={s.label} fill={SERIES[i]} radius={BAR_RADIUS} maxBarSize={28} />)}
            </BarChart>
          )}
        </ResponsiveContainer>
      </ChartCard>

      <Card className="overflow-hidden">
        {r.rows.length === 0 ? <EmptyState title="No data for this period" /> : (
          <Table>
            <TableHeader><TableRow>{r.columns.map((c) => <TableHead key={c.key}>{c.label}</TableHead>)}</TableRow></TableHeader>
            <TableBody>
              {r.rows.map((row, i) => (
                <TableRow key={i}>
                  {r.columns.map((c, j) => (
                    <TableCell key={c.key} className={cn(j > 0 && typeof row[c.key] === 'number' && 'text-right tabular-nums')}>
                      {row[c.key] === null || row[c.key] === undefined ? '—' : String(row[c.key])}
                    </TableCell>
                  ))}
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>
    </div>
  )
}
