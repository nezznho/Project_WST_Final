import { Check, ShieldCheck, UserRound, X } from 'lucide-react'
import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { DataTable, type Column } from '@/components/common/DataTable'
import { DateRangeFilter, FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { MaskedText } from '@/components/common/MaskedText'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Tabs, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { usePermission } from '@/hooks/usePermission'
import { useListParams } from '@/hooks/useListParams'
import { formatDate } from '@/lib/format'
import { humanize } from '@/lib/utils'
import { VerifyPatientDialog, type VerifyTarget } from '../components/VerifyPatientDialog'
import { useBarangays, usePatients } from '../hooks'
import type { PatientListItem } from '../types'

export function PatientListPage() {
  const { params, setParams, reset } = useListParams({ sort: 'registered_at', direction: 'desc' })
  const list = usePatients(params)
  const pendingCount = usePatients({ registration_status: 'pending', per_page: 1 }).data?.meta.total
  const barangays = useBarangays()
  const { can } = usePermission()
  const navigate = useNavigate()
  const [verifyTarget, setVerifyTarget] = useState<VerifyTarget | null>(null)
  const queue = params.registration_status === 'pending'
  const canOpen = can('patients.view_full_profile')

  const columns = useMemo<Column<PatientListItem>[]>(() => [
    { id: 'patient_code', header: 'Patient ID', enableSorting: true, cell: ({ row }) => <span className="font-mono text-[13px] font-medium">{row.original.patient_code}</span> },
    { id: 'name', header: 'Name', enableSorting: true, cell: ({ row }) => <MaskedText value={row.original.masked_name} /> },
    { id: 'sex', header: 'Sex / Age', cell: ({ row }) => <span>{humanize(row.original.sex)}{row.original.age !== null && `, ${row.original.age}`}</span> },
    { id: 'barangay', header: 'Barangay', enableSorting: true, cell: ({ row }) => row.original.barangay },
    { id: 'contact', header: 'Contact', cell: ({ row }) => <MaskedText value={row.original.masked_contact} /> },
    { id: 'status', header: 'Registration', enableSorting: true, cell: ({ row }) => (
      <span className="flex items-center gap-1.5">
        <StatusBadge status={row.original.registration_status} />
        {row.original.has_account && <Badge variant="outline" title="Has a citizen portal account">Account</Badge>}
      </span>
    ) },
    { id: 'registered_at', header: 'Registered', enableSorting: true, cell: ({ row }) => <span className="text-muted-foreground">{formatDate(row.original.registered_at)}</span> },
    ...(queue && can('patients.verify')
      ? [{
          id: 'verify', header: () => <span className="sr-only">Verify</span>,
          cell: ({ row: { original: p } }: { row: { original: PatientListItem } }) => (
            <div className="flex justify-end gap-1" onClick={(e) => e.stopPropagation()}>
              <Button size="sm" variant="outline" onClick={() => setVerifyTarget({ id: p.id, patient_code: p.patient_code, decision: 'verified' })}><Check /> Verify</Button>
              <Button size="sm" variant="ghost" onClick={() => setVerifyTarget({ id: p.id, patient_code: p.patient_code, decision: 'rejected' })} aria-label={`Reject ${p.patient_code}`}><X /></Button>
            </div>
          ),
        } as Column<PatientListItem>]
      : []),
  ], [queue, can])

  return (
    <>
      <PageHeader title="Patient Management" description="Central patient registry. Each person has one Patient ID that links all their service records." />

      <Alert variant="info" className="mb-4">
        <ShieldCheck />
        <AlertDescription>
          Names and contact numbers are masked under the Data Privacy Act (RA 10173). Opening a full profile is recorded in the audit trail.
        </AlertDescription>
      </Alert>

      <Tabs value={queue ? 'queue' : 'all'} onValueChange={(v) => setParams({ registration_status: v === 'queue' ? 'pending' : undefined })} className="mb-4">
        <TabsList>
          <TabsTrigger value="all">All patients</TabsTrigger>
          <TabsTrigger value="queue">
            Verification queue
            {!!pendingCount && <span className="rounded-full bg-amber-100 px-1.5 text-xs font-semibold text-amber-900">{pendingCount}</span>}
          </TabsTrigger>
        </TabsList>
      </Tabs>

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Search Patient ID or name…" />
        <SelectFilter label="Barangay" value={params.barangay} onChange={(v) => setParams({ barangay: v })} options={(barangays.data ?? []).map((b) => ({ value: b, label: b }))} />
        {!queue && <SelectFilter label="Registration" value={params.registration_status} onChange={(v) => setParams({ registration_status: v })} options={['pending', 'verified', 'rejected'].map((s) => ({ value: s, label: humanize(s) }))} />}
        <SelectFilter label="Sex" value={params.sex} onChange={(v) => setParams({ sex: v })} options={[{ value: 'male', label: 'Male' }, { value: 'female', label: 'Female' }]} />
        <DateRangeFilter from={params.from} to={params.to} onChange={(from, to) => setParams({ from, to })} />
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
        onRowClick={canOpen ? (p) => navigate(`/patients/${p.id}`) : undefined}
        empty={{ icon: UserRound, title: queue ? 'No pending registrations' : 'No patients found', description: queue ? 'All registrations have been reviewed.' : 'Try another search or filter.' }}
      />

      <RequirePermission permission="patients.verify">
        <VerifyPatientDialog target={verifyTarget} onClose={() => setVerifyTarget(null)} />
      </RequirePermission>
    </>
  )
}
