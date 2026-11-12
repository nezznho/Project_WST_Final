import { Send } from 'lucide-react'
import { useMemo } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { MaskedText } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/hooks/usePermission'
import { useListParams } from '@/hooks/useListParams'
import { formatDateTime } from '@/lib/format'
import { humanize } from '@/lib/utils'
import { AnnouncementsPanel } from '../components/AnnouncementsPanel'
import { TemplatesPanel } from '../components/TemplatesPanel'
import { useNotificationLogs } from '../hooks'
import type { NotificationLog } from '../types'

export function NotificationsPage() {
  const { params, setParams } = useListParams()
  const { can } = usePermission()
  const tab = params.tab ?? 'announcements'

  return (
    <>
      <PageHeader title="Notification Management" description="Announcements, message templates and the log of notifications sent." />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v === 'announcements' ? undefined : v, search: undefined, sort: undefined, direction: undefined, page: undefined })}>
        <TabsList>
          <TabsTrigger value="announcements">Announcements</TabsTrigger>
          {can('notifications.manage') && <TabsTrigger value="templates">Templates</TabsTrigger>}
          {can('notifications.manage') && <TabsTrigger value="logs">Sent log</TabsTrigger>}
        </TabsList>
        <TabsContent value="announcements"><AnnouncementsPanel /></TabsContent>
        <TabsContent value="templates"><TemplatesPanel /></TabsContent>
        <TabsContent value="logs"><LogsPanel /></TabsContent>
      </Tabs>
    </>
  )
}

function LogsPanel() {
  const { params, setParams, reset } = useListParams({ sort: 'sent_at', direction: 'desc' })
  const { tab: _t, ...apiParams } = params
  void _t
  const logs = useNotificationLogs(apiParams)

  const columns = useMemo<Column<NotificationLog>[]>(() => [
    { id: 'sent_at', header: 'Sent', enableSorting: true, cell: ({ row }) => formatDateTime(row.original.sent_at) },
    { id: 'channel', header: 'Channel', enableSorting: true, cell: ({ row }) => row.original.channel === 'in_app' ? 'In-app' : row.original.channel.toUpperCase() },
    { id: 'template', header: 'Template', cell: ({ row }) => humanize(row.original.template_key ?? 'custom') },
    { id: 'recipient', header: 'Recipient', cell: ({ row }) => <MaskedText value={row.original.recipient} /> },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <span title={row.original.error ?? undefined}><StatusBadge status={row.original.status} /></span> },
    { id: 'error', header: 'Error', cell: ({ row }) => <span className="text-xs text-muted-foreground">{row.original.error ?? '—'}</span> },
  ], [])

  return (
    <>
      <FilterBar onReset={() => { reset(); setParams({ tab: 'logs' }) }}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Recipient or template…" />
        <SelectFilter label="Channel" value={params.channel} onChange={(v) => setParams({ channel: v })} options={[{ value: 'sms', label: 'SMS' }, { value: 'email', label: 'Email' }, { value: 'in_app', label: 'In-app' }]} />
        <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={['queued', 'sent', 'failed'].map((s) => ({ value: s, label: humanize(s) }))} />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
      </FilterBar>
      <DataTable columns={columns} page={logs.data} isLoading={logs.isLoading} isFetching={logs.isFetching}
        sort={params.sort} direction={params.direction as 'asc' | 'desc'} onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })} onPerPageChange={(per_page) => setParams({ per_page })}
        empty={{ icon: Send, title: 'No notifications sent' }} />
    </>
  )
}
