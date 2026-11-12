import { Download, Loader2, ScrollText, ShieldAlert } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useStaffList } from '@/features/staff/hooks'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { AuditDiffSheet } from '../components/AuditDiffSheet'
import { useAuditFilters, useAuditLogs, useExportAudit, useLoginActivities } from '../hooks'
import type { AuditLogEntry, LoginActivity } from '../types'

const DANGER_ACTIONS = ['login_failed', 'locked', 'deleted', 'deactivated', 'cancelled', 'backup_deleted']

export function AuditPage() {
  const { params, setParams } = useListParams()
  const tab = params.tab ?? 'logs'

  return (
    <>
      <PageHeader title="Audit Trail" description="Every sign-in, change, profile view, export and backup action. Entries are append-only and cannot be edited or deleted." />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v === 'logs' ? undefined : v, search: undefined, page: undefined, status: undefined })}>
        <TabsList>
          <TabsTrigger value="logs">Activity log</TabsTrigger>
          <TabsTrigger value="logins">Sign-in activity</TabsTrigger>
        </TabsList>
        <TabsContent value="logs"><AuditLogsPanel /></TabsContent>
        <TabsContent value="logins"><LoginActivityPanel /></TabsContent>
      </Tabs>
    </>
  )
}

function AuditLogsPanel() {
  const { params, setParams, reset } = useListParams({ sort: 'created_at', direction: 'desc' })
  const { tab: _t, ...apiParams } = params
  void _t
  const logs = useAuditLogs(apiParams)
  const filters = useAuditFilters()
  const users = useStaffList({ per_page: 100, sort: 'name', direction: 'asc' })
  const exporter = useExportAudit()
  const [selected, setSelected] = useState<number | null>(null)

  const columns = useMemo<Column<AuditLogEntry>[]>(() => [
    { id: 'created_at', header: 'When', enableSorting: true, cell: ({ row }) => <span className="whitespace-nowrap">{formatDateTime(row.original.created_at)}</span> },
    { id: 'user', header: 'User', cell: ({ row }) => row.original.user?.name ?? <span className="text-muted-foreground">System</span> },
    { id: 'action', header: 'Action', enableSorting: true, cell: ({ row }) => <Badge variant={DANGER_ACTIONS.includes(row.original.action) ? 'danger' : 'secondary'}>{humanize(row.original.action)}</Badge> },
    { id: 'module', header: 'Module', enableSorting: true, cell: ({ row }) => humanize(row.original.module) },
    { id: 'description', header: 'Description', cell: ({ row }) => <span className="line-clamp-2 max-w-md">{row.original.description}</span> },
    { id: 'ip', header: 'IP address', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ip_address}</span> },
    { id: 'diff', header: '', cell: ({ row }) => row.original.has_changes && <Badge variant="outline">Diff</Badge> },
  ], [])

  return (
    <>
      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Search description…" />
        <SelectFilter label="User" value={params.user_id} onChange={(v) => setParams({ user_id: v })} options={(users.data?.data ?? []).map((u) => ({ value: u.id, label: u.full_name }))} />
        <SelectFilter label="Action" value={params.action} onChange={(v) => setParams({ action: v })} options={(filters.data?.actions ?? []).map((a) => ({ value: a, label: humanize(a) }))} />
        <SelectFilter label="Module" value={params.module} onChange={(v) => setParams({ module: v })} options={(filters.data?.modules ?? []).map((m) => ({ value: m, label: humanize(m) }))} />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
        <label className="flex flex-col gap-1 text-xs font-medium text-muted-foreground">
          IP address
          <Input value={params.ip_address ?? ''} onChange={(e) => setParams({ ip_address: e.target.value })} className="w-36" placeholder="e.g. 192.168.1.5" />
        </label>
        <RequirePermission permission="audit.export">
          <Button variant="outline" className="ml-auto" disabled={exporter.isPending}
            onClick={() => exporter.mutate(apiParams, { onSuccess: () => toast.success('Audit trail exported (CSV).'), onError: (e) => toast.error(getErrorMessage(e)) })}>
            {exporter.isPending ? <Loader2 className="animate-spin" /> : <Download />} Export CSV
          </Button>
        </RequirePermission>
      </FilterBar>
      <DataTable columns={columns} page={logs.data} isLoading={logs.isLoading} isFetching={logs.isFetching}
        sort={params.sort} direction={params.direction as 'asc' | 'desc'} onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })} onPerPageChange={(per_page) => setParams({ per_page })}
        onRowClick={(l) => setSelected(l.id)}
        rowClassName={(l) => (DANGER_ACTIONS.includes(l.action) ? 'bg-red-50/50' : undefined)}
        empty={{ icon: ScrollText, title: 'No audit entries match the filters' }} />
      <AuditDiffSheet id={selected} onClose={() => setSelected(null)} />
    </>
  )
}

function LoginActivityPanel() {
  const { params, setParams, reset } = useListParams({ sort: 'created_at', direction: 'desc' })
  const { tab: _t, ...apiParams } = params
  void _t
  const activities = useLoginActivities(apiParams)

  const columns = useMemo<Column<LoginActivity>[]>(() => [
    { id: 'created_at', header: 'When', enableSorting: true, cell: ({ row }) => formatDateTime(row.original.created_at) },
    { id: 'status', header: 'Result', enableSorting: true, cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        {row.original.status === 'failed' && <ShieldAlert className="size-4 text-destructive" aria-hidden />}
        <StatusBadge status={row.original.status === 'success' ? 'success' : row.original.status} label={row.original.status === 'success' ? 'Signed in' : row.original.status === 'logout' ? 'Signed out' : 'Failed'} />
      </span>
    ) },
    { id: 'user', header: 'Account', cell: ({ row }) => <span>{row.original.user?.name ?? <span className="text-muted-foreground">Unknown account</span>}<span className="block text-xs text-muted-foreground">{row.original.email_attempted}</span></span> },
    { id: 'reason', header: 'Reason', cell: ({ row }) => row.original.failure_reason ? humanize(row.original.failure_reason) : '—' },
    { id: 'ip', header: 'IP address', cell: ({ row }) => <span className="font-mono text-xs">{row.original.ip_address}</span> },
    { id: 'agent', header: 'Browser', cell: ({ row }) => <span className="line-clamp-1 max-w-xs text-xs text-muted-foreground" title={row.original.user_agent ?? ''}>{row.original.user_agent}</span> },
  ], [])

  return (
    <>
      <FilterBar onReset={() => { reset(); setParams({ tab: 'logins' }) }}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Email or IP address…" />
        <SelectFilter label="Result" value={params.status} onChange={(v) => setParams({ status: v })} options={[{ value: 'success', label: 'Signed in' }, { value: 'failed', label: 'Failed' }, { value: 'logout', label: 'Signed out' }]} />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
      </FilterBar>
      <DataTable columns={columns} page={activities.data} isLoading={activities.isLoading} isFetching={activities.isFetching}
        sort={params.sort} direction={params.direction as 'asc' | 'desc'} onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })} onPerPageChange={(per_page) => setParams({ per_page })}
        rowClassName={(a) => (a.status === 'failed' ? 'bg-red-50/60' : undefined)}
        empty={{ title: 'No sign-in activity' }} />
    </>
  )
}
