import { MessageSquareText, Star } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { AXIS, BAR_RADIUS, ChartLegend, ChartTooltip, GRID, SERIES } from '@/components/charts/chart-theme'
import { ChartCard } from '@/components/common/ChartCard'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DetailItem, Field } from '@/components/common/Field'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { KpiCard } from '@/components/common/KpiCard'
import { MaskedText } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Select, Textarea } from '@/components/ui/form-controls'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useServiceOptions } from '@/features/services/hooks'
import { useListParams } from '@/hooks/useListParams'
import { formatDate, formatDateTime, formatNumber } from '@/lib/format'
import { getErrorMessage, isValidationError } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { useFeedback, useFeedbackList, useFeedbackStats, useUpdateFeedback } from '../hooks'
import type { Feedback, FeedbackStatus } from '../types'

function Stars({ value }: { value: number | null }) {
  if (!value) return <span className="text-muted-foreground">—</span>
  return (
    <span className="inline-flex items-center gap-0.5" aria-label={`${value} out of 5`}>
      {Array.from({ length: 5 }).map((_, i) => <Star key={i} className={i < value ? 'size-3.5 fill-amber-400 text-amber-400' : 'size-3.5 text-slate-300'} aria-hidden />)}
    </span>
  )
}

export function FeedbackPage() {
  const { params, setParams, reset } = useListParams({ sort: 'created_at', direction: 'desc' })
  const list = useFeedbackList(params)
  const stats = useFeedbackStats()
  const serviceOptions = useServiceOptions()
  const [selected, setSelected] = useState<number | null>(null)
  const s = stats.data

  const columns = useMemo<Column<Feedback>[]>(() => [
    { id: 'created_at', header: 'Received', enableSorting: true, cell: ({ row }) => formatDate(row.original.created_at) },
    { id: 'type', header: 'Type', cell: ({ row }) => <Badge variant={row.original.type === 'complaint' ? 'danger' : row.original.type === 'suggestion' ? 'info' : 'secondary'}>{humanize(row.original.type)}</Badge> },
    { id: 'subject', header: 'Subject', cell: ({ row }) => <span><span className="font-medium">{row.original.subject}</span><span className="block max-w-md truncate text-xs text-muted-foreground">{row.original.message}</span></span> },
    { id: 'service', header: 'Service', cell: ({ row }) => row.original.service ?? '—' },
    { id: 'rating', header: 'Rating', enableSorting: true, cell: ({ row }) => <Stars value={row.original.rating} /> },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ], [])

  return (
    <>
      <PageHeader title="Feedback Management" description="Ratings, complaints and suggestions from citizens. Respond and track them to resolution." />

      <div className="mb-4 grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
        <KpiCard label="Feedback received" value={s?.total} icon={MessageSquareText} loading={stats.isLoading} />
        <KpiCard label="Average rating" value={s?.average_rating != null ? `${formatNumber(s.average_rating, 2)} / 5` : '—'} icon={Star} loading={stats.isLoading} />
        <KpiCard label="Awaiting action" value={(s?.by_status.new ?? 0) + (s?.by_status.in_review ?? 0)} icon={MessageSquareText} loading={stats.isLoading} hint="New and in review" />
        <KpiCard label="Resolved" value={s?.by_status.resolved} icon={MessageSquareText} loading={stats.isLoading} />
      </div>

      <div className="mb-4 grid gap-4 lg:grid-cols-2">
        <ChartCard title="Ratings" description="How many responses gave each star rating" loading={stats.isLoading} empty={!s?.rating_distribution.some((r) => r.total)}
          table={{ columns: [{ key: 'rating', label: 'Stars' }, { key: 'total', label: 'Responses' }], rows: s?.rating_distribution ?? [] }}>
          <ResponsiveContainer width="100%" height="100%">
            <BarChart data={s?.rating_distribution} margin={{ top: 8, right: 8, left: -16, bottom: 0 }}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="rating" {...AXIS} tickFormatter={(r: number) => `${r}★`} />
              <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
              <Tooltip content={<ChartTooltip labelFormatter={(l) => `${l} star`} />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
              <Bar dataKey="total" name="Responses" fill={SERIES[0]} radius={BAR_RADIUS} maxBarSize={44} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
        <ChartCard title="Complaints and suggestions" description="Per month" loading={stats.isLoading} empty={!s?.complaints_per_month.length}
          table={{ columns: [{ key: 'month', label: 'Month' }, { key: 'complaints', label: 'Complaints' }, { key: 'suggestions', label: 'Suggestions' }], rows: s?.complaints_per_month ?? [] }}>
          <ChartLegend items={[{ label: 'Complaints', color: SERIES[1] }, { label: 'Suggestions', color: SERIES[0] }]} />
          <ResponsiveContainer width="100%" height="88%">
            <BarChart data={s?.complaints_per_month} margin={{ top: 8, right: 8, left: -16, bottom: 0 }} barGap={2}>
              <CartesianGrid {...GRID} />
              <XAxis dataKey="month" {...AXIS} tickFormatter={(m: string) => m.split(' ')[0]} />
              <YAxis allowDecimals={false} {...AXIS} axisLine={false} />
              <Tooltip content={<ChartTooltip />} cursor={{ fill: 'hsl(168 55% 94% / 0.6)' }} />
              <Bar dataKey="complaints" name="Complaints" fill={SERIES[1]} radius={BAR_RADIUS} maxBarSize={20} />
              <Bar dataKey="suggestions" name="Suggestions" fill={SERIES[0]} radius={BAR_RADIUS} maxBarSize={20} />
            </BarChart>
          </ResponsiveContainer>
        </ChartCard>
      </div>

      <Tabs value={params.type ?? 'all'} onValueChange={(v) => setParams({ type: v === 'all' ? undefined : v })} className="mb-3">
        <TabsList>
          <TabsTrigger value="all">All</TabsTrigger>
          <TabsTrigger value="rating">Ratings ({s?.by_type.rating ?? 0})</TabsTrigger>
          <TabsTrigger value="complaint">Complaints ({s?.by_type.complaint ?? 0})</TabsTrigger>
          <TabsTrigger value="suggestion">Suggestions ({s?.by_type.suggestion ?? 0})</TabsTrigger>
        </TabsList>
      </Tabs>

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Search subject or message…" />
        <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={['new', 'in_review', 'resolved', 'dismissed'].map((x) => ({ value: x, label: humanize(x) }))} />
        <SelectFilter label="Rating" value={params.rating} onChange={(v) => setParams({ rating: v })} options={[5, 4, 3, 2, 1].map((r) => ({ value: r, label: `${r} star${r > 1 ? 's' : ''}` }))} />
        <SelectFilter label="Service" value={params.healthcare_service_id} onChange={(v) => setParams({ healthcare_service_id: v })} options={serviceOptions} />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
      </FilterBar>

      <DataTable columns={columns} page={list.data} isLoading={list.isLoading} isFetching={list.isFetching}
        sort={params.sort} direction={params.direction as 'asc' | 'desc'} onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })} onPerPageChange={(per_page) => setParams({ per_page })}
        onRowClick={(f) => setSelected(f.id)} empty={{ icon: MessageSquareText, title: 'No feedback found' }} />

      <FeedbackDrawer id={selected} onClose={() => setSelected(null)} />
    </>
  )
}

function FeedbackDrawer({ id, onClose }: { id: number | null; onClose: () => void }) {
  const feedback = useFeedback(id)
  const update = useUpdateFeedback()
  const [status, setStatus] = useState<FeedbackStatus>('in_review')
  const [response, setResponse] = useState('')
  const [error, setError] = useState<string | null>(null)
  const f = feedback.data

  useEffect(() => {
    if (f) { setStatus(f.status === 'new' ? 'in_review' : f.status); setResponse(f.response ?? ''); setError(null) }
  }, [f])

  const save = () =>
    f && update.mutate({ id: f.id, status, response: response || null }, {
      onSuccess: () => { toast.success('Feedback updated.'); onClose() },
      onError: (e) => (isValidationError(e) ? setError(Object.values(e.response!.data.errors)[0][0]) : toast.error(getErrorMessage(e))),
    })

  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="max-w-lg">
        <SheetHeader><SheetTitle>{f?.subject ?? 'Feedback'}</SheetTitle></SheetHeader>
        <SheetBody className="space-y-5">
          {feedback.isLoading || !f ? <Skeleton className="h-64" /> : (
            <>
              <dl className="grid grid-cols-2 gap-4">
                <DetailItem label="Type">{humanize(f.type)}</DetailItem>
                <DetailItem label="Rating"><Stars value={f.rating} /></DetailItem>
                <DetailItem label="Service">{f.service}</DetailItem>
                <DetailItem label="Received">{formatDateTime(f.created_at)}</DetailItem>
                <DetailItem label="From">{f.patient ? <span><span className="font-mono">{f.patient.patient_code}</span> <MaskedText value={f.patient.masked_name} className="text-xs" /></span> : 'Anonymous'}</DetailItem>
                <DetailItem label="Status"><StatusBadge status={f.status} /></DetailItem>
              </dl>
              <div className="rounded-lg border bg-muted/40 p-3 text-sm whitespace-pre-line">{f.message}</div>
              {f.handled_by && <p className="text-xs text-muted-foreground">Last handled by {f.handled_by}{f.responded_at && ` on ${formatDateTime(f.responded_at)}`}</p>}
              <RequirePermission permission="feedback.manage" fallback={f.response && <DetailItem label="Response">{f.response}</DetailItem>}>
                <Field id="fb-status" label="Status">
                  <Select id="fb-status" value={status} onChange={(e) => setStatus(e.target.value as FeedbackStatus)}>
                    {['new', 'in_review', 'resolved', 'dismissed'].map((x) => <option key={x} value={x}>{humanize(x)}</option>)}
                  </Select>
                </Field>
                <Field id="fb-response" label="Response to the citizen" hint="Required when resolving" error={error ?? undefined}>
                  <Textarea id="fb-response" rows={5} value={response} onChange={(e) => setResponse(e.target.value)} maxLength={2000} />
                </Field>
              </RequirePermission>
            </>
          )}
        </SheetBody>
        <RequirePermission permission="feedback.manage">
          <SheetFooter>
            <Button variant="outline" onClick={onClose}>Close</Button>
            <Button onClick={save} disabled={update.isPending || !f}>Save</Button>
          </SheetFooter>
        </RequirePermission>
      </SheetContent>
    </Sheet>
  )
}
