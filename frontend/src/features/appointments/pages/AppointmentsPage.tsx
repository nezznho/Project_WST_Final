import { CalendarDays, List } from 'lucide-react'
import { useMemo, useState } from 'react'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { MaskedText } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { useDepartments } from '@/features/roles/hooks'
import { useServiceOptions } from '@/features/services/hooks'
import { useListParams } from '@/hooks/useListParams'
import { formatDate, formatTime, isoDate } from '@/lib/format'
import { humanize } from '@/lib/utils'
import { AppointmentCalendarView } from '../components/AppointmentCalendarView'
import { AppointmentDetailSheet } from '../components/AppointmentDetailSheet'
import { useAppointments } from '../hooks'
import { APPOINTMENT_STATUSES, type Appointment } from '../types'

export function AppointmentsPage() {
  const { params, setParams, reset } = useListParams({ sort: 'scheduled_date', direction: 'desc' })
  const view = params.view === 'calendar' ? 'calendar' : 'table'
  const { view: _view, month: _month, ...apiParams } = params
  void _view; void _month
  const list = useAppointments(apiParams)
  const departments = useDepartments()
  const serviceOptions = useServiceOptions()
  const [selected, setSelected] = useState<number | null>(null)
  const month = params.month ?? isoDate(new Date()).slice(0, 7)

  const columns = useMemo<Column<Appointment>[]>(() => [
    { id: 'reference_no', header: 'Reference', enableSorting: true, cell: ({ row }) => <span className="font-mono text-[13px]">{row.original.reference_no}</span> },
    { id: 'scheduled_date', header: 'Schedule', enableSorting: true, cell: ({ row }) => <span>{formatDate(row.original.scheduled_date)}<span className="block text-xs text-muted-foreground">{formatTime(row.original.scheduled_time)}</span></span> },
    { id: 'patient', header: 'Patient', cell: ({ row }) => <span><span className="font-mono text-[13px]">{row.original.patient.patient_code}</span><span className="block"><MaskedText value={row.original.patient.masked_name} className="text-xs" /></span></span> },
    { id: 'service', header: 'Service', cell: ({ row }) => <span>{row.original.service.name}<span className="block text-xs text-muted-foreground">{row.original.service.department}</span></span> },
    { id: 'staff', header: 'Assigned staff', cell: ({ row }) => row.original.assigned_staff?.name ?? <span className="text-muted-foreground">—</span> },
    { id: 'source', header: 'Source', cell: ({ row }) => humanize(row.original.source) },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
  ], [])

  return (
    <>
      <PageHeader title="Appointment Monitoring" description="Read-only view of all appointments. Cancelling requires a reason and is audit-logged." />

      <Tabs value={view} onValueChange={(v) => setParams({ view: v === 'calendar' ? 'calendar' : undefined })} className="mb-4">
        <TabsList>
          <TabsTrigger value="table"><List className="size-4" /> Table</TabsTrigger>
          <TabsTrigger value="calendar"><CalendarDays className="size-4" /> Calendar and utilization</TabsTrigger>
        </TabsList>
      </Tabs>

      {view === 'calendar' ? (
        <>
          <FilterBar>
            <SelectFilter label="Service" value={params.healthcare_service_id} onChange={(v) => setParams({ healthcare_service_id: v, view: 'calendar', month })} options={serviceOptions} allLabel="All services" />
          </FilterBar>
          <AppointmentCalendarView
            month={month}
            serviceId={params.healthcare_service_id}
            onMonthChange={(m) => setParams({ month: m, view: 'calendar' })}
            onSelectDay={(date) => setParams({ view: undefined, month: undefined, from: date, to: date })}
          />
        </>
      ) : (
        <>
          <FilterBar onReset={reset}>
            <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Reference no. or Patient ID…" />
            <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
            <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={APPOINTMENT_STATUSES.map((s) => ({ value: s, label: humanize(s) }))} />
            <SelectFilter label="Department" value={params.department_id} onChange={(v) => setParams({ department_id: v })} options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))} />
            <SelectFilter label="Service" value={params.healthcare_service_id} onChange={(v) => setParams({ healthcare_service_id: v })} options={serviceOptions} />
            <SelectFilter label="Source" value={params.source} onChange={(v) => setParams({ source: v })} options={[{ value: 'online', label: 'Online' }, { value: 'walk_in', label: 'Walk-in' }]} />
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
            onRowClick={(a) => setSelected(a.id)}
            empty={{ icon: CalendarDays, title: 'No appointments found' }}
          />
        </>
      )}

      <AppointmentDetailSheet id={selected} onClose={() => setSelected(null)} />
    </>
  )
}
