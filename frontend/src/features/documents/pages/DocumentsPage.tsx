import { AlertTriangle, FileClock, FileText, Timer } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { KpiCard } from '@/components/common/KpiCard'
import { MaskedText } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Card } from '@/components/ui/card'
import { Checkbox } from '@/components/ui/form-controls'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useListParams } from '@/hooks/useListParams'
import { formatDate, formatNumber } from '@/lib/format'
import { humanize } from '@/lib/utils'
import { DocumentDetailSheet } from '../components/DocumentDetailSheet'
import { useDocumentStats, useDocuments } from '../hooks'
import { DOCUMENT_STATUSES, DOCUMENT_TYPES, type DocumentApplication } from '../types'

export function DocumentsPage() {
  const { params, setParams, reset } = useListParams({ sort: 'submitted_at', direction: 'desc' })
  const list = useDocuments(params)
  const stats = useDocumentStats()
  const [selected, setSelected] = useState<number | null>(null)
  const s = stats.data
  const open = s ? s.by_status.pending + s.by_status.processing + s.by_status.for_approval : undefined
  const avgDays = s?.per_type.filter((t) => t.average_processing_days !== null)
  const overallAvg = avgDays?.length ? avgDays.reduce((a, t) => a + (t.average_processing_days ?? 0) * t.total, 0) / avgDays.reduce((a, t) => a + t.total, 0) : null

  const columns = useMemo<Column<DocumentApplication>[]>(() => [
    { id: 'reference_no', header: 'Reference', enableSorting: true, cell: ({ row }) => <span className="font-mono text-[13px]">{row.original.reference_no}</span> },
    { id: 'document_type', header: 'Document', enableSorting: true, cell: ({ row }) => row.original.document_label },
    { id: 'applicant', header: 'Applicant', cell: ({ row }) => <MaskedText value={row.original.applicant_name} /> },
    { id: 'submitted_at', header: 'Submitted', enableSorting: true, cell: ({ row }) => formatDate(row.original.submitted_at) },
    { id: 'due', header: 'Due', cell: ({ row }) => <span className={row.original.is_overdue ? 'font-medium text-destructive' : 'text-muted-foreground'}>{formatDate(row.original.due_at)}</span> },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <span className="flex flex-wrap gap-1"><StatusBadge status={row.original.status} />{row.original.is_overdue && <StatusBadge status="overdue" />}</span> },
  ], [])

  return (
    <>
      <PageHeader title="Document Application Monitoring" description="Track applications, processing time and overdue items. Overdue = still open past the service's processing days." />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Total applications" value={s?.total} icon={FileText} loading={stats.isLoading} />
        <KpiCard label="Open" value={open} icon={FileClock} loading={stats.isLoading} hint="Pending, processing, for approval" />
        <KpiCard label="Overdue" value={s?.overdue} icon={AlertTriangle} loading={stats.isLoading} />
        <KpiCard label="Avg. processing time" value={overallAvg !== null ? `${formatNumber(overallAvg, 1)} days` : '—'} icon={Timer} loading={stats.isLoading} hint="Submission to release" />
      </div>

      <Tabs value={params.document_type ?? 'all'} onValueChange={(v) => setParams({ document_type: v === 'all' ? undefined : v })} className="mb-4">
        <TabsList className="flex-wrap justify-start">
          <TabsTrigger value="all">All types</TabsTrigger>
          {DOCUMENT_TYPES.map((t) => {
            const row = s?.per_type.find((p) => p.document_type === t.value)
            return (
              <TabsTrigger key={t.value} value={t.value}>
                {t.label}
                {!!row?.overdue && <span className="rounded-full bg-red-100 px-1.5 text-xs font-semibold text-red-700" title="Overdue">{row.overdue}</span>}
              </TabsTrigger>
            )
          })}
        </TabsList>
      </Tabs>

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Reference or applicant…" />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
        <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={DOCUMENT_STATUSES.map((x) => ({ value: x, label: humanize(x) }))} />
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
        onRowClick={(d) => setSelected(d.id)}
        rowClassName={(d) => (d.is_overdue ? 'bg-red-50/60' : undefined)}
        empty={{ icon: FileText, title: 'No applications found' }}
      />

      <Card className="mt-6 overflow-hidden">
        <h2 className="px-5 pt-5 font-semibold">Processing time per document type</h2>
        <Table className="mt-2">
          <TableHeader>
            <TableRow>
              <TableHead>Document type</TableHead>
              <TableHead className="text-right">Total</TableHead>
              <TableHead className="text-right">Open</TableHead>
              <TableHead className="text-right">Overdue</TableHead>
              <TableHead className="text-right">Target (days)</TableHead>
              <TableHead className="text-right">Average (days)</TableHead>
            </TableRow>
          </TableHeader>
          <TableBody>
            {s?.per_type.filter((t) => t.total > 0).map((t) => (
              <TableRow key={t.document_type}>
                <TableCell>{t.label}</TableCell>
                <TableCell className="text-right tabular-nums">{t.total}</TableCell>
                <TableCell className="text-right tabular-nums">{t.open}</TableCell>
                <TableCell className="text-right tabular-nums">{t.overdue ? <span className="font-medium text-destructive">{t.overdue}</span> : 0}</TableCell>
                <TableCell className="text-right tabular-nums">{t.processing_days_target ?? '—'}</TableCell>
                <TableCell className="text-right tabular-nums">{formatNumber(t.average_processing_days, 1)}</TableCell>
              </TableRow>
            ))}
          </TableBody>
        </Table>
      </Card>

      <DocumentDetailSheet id={selected} onClose={() => setSelected(null)} />
    </>
  )
}
