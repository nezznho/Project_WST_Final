import { KeyRound, Lock, MoreHorizontal, Pencil, Plus, ShieldPlus, UserCheck, UserX, Users } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { Field } from '@/components/common/Field'
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuSeparator, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Checkbox, Select, Textarea } from '@/components/ui/form-controls'
import { useDepartments, useRoles } from '@/features/roles/hooks'
import { usePermission } from '@/hooks/usePermission'
import { useListParams } from '@/hooks/useListParams'
import { formatRelative } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { StaffFormSheet } from '../components/StaffFormSheet'
import { StaffPermissionsDialog } from '../components/StaffPermissionsDialog'
import { TemporaryPasswordDialog } from '../components/TemporaryPasswordDialog'
import { useStaffList, useStaffMutations } from '../hooks'
import type { Staff } from '../types'

export function StaffListPage() {
  const { params, setParams, reset } = useListParams({ sort: 'name', direction: 'asc' })
  const list = useStaffList(params)
  const departments = useDepartments()
  const roles = useRoles()
  const { can } = usePermission()
  const { setStatus, resetPassword } = useStaffMutations()

  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<Staff | null>(null)
  const [statusTarget, setStatusTarget] = useState<Staff | null>(null)
  const [newStatus, setNewStatus] = useState<'inactive' | 'suspended'>('inactive')
  const [reason, setReason] = useState('')
  const [resetTarget, setResetTarget] = useState<Staff | null>(null)
  const [sendEmail, setSendEmail] = useState(true)
  const [tempPassword, setTempPassword] = useState<{ value: string; name: string } | null>(null)
  const [permissionsFor, setPermissionsFor] = useState<number | null>(null)

  const deactivating = statusTarget?.status === 'active'

  const columns = useMemo<Column<Staff>[]>(() => [
    {
      id: 'name', header: 'Name', enableSorting: true,
      cell: ({ row: { original: s } }) => (
        <div className="min-w-0">
          <p className="flex items-center gap-1.5 font-medium">
            {s.full_name}
            {s.is_self && <Badge variant="info">You</Badge>}
            {s.is_locked && <Lock className="size-3.5 text-destructive" aria-label="Locked after failed sign-ins" />}
          </p>
          <p className="truncate text-xs text-muted-foreground">{s.email}</p>
        </div>
      ),
    },
    { id: 'position', header: 'Position', enableSorting: true, cell: ({ row }) => <span>{row.original.position ?? '—'}<span className="block text-xs text-muted-foreground">{row.original.employee_id}</span></span> },
    { id: 'department', header: 'Department', cell: ({ row }) => row.original.department?.name ?? '—' },
    { id: 'role', header: 'Role', cell: ({ row }) => <Badge variant={row.original.role === 'super_admin' ? 'default' : 'secondary'}>{humanize(row.original.role ?? '—')}</Badge> },
    { id: 'status', header: 'Status', enableSorting: true, cell: ({ row }) => <StatusBadge status={row.original.status} /> },
    { id: 'last_login_at', header: 'Last sign-in', enableSorting: true, cell: ({ row }) => <span className="text-muted-foreground">{row.original.last_login_at ? formatRelative(row.original.last_login_at) : 'Never'}</span> },
    {
      id: 'actions', header: () => <span className="sr-only">Actions</span>, size: 48,
      cell: ({ row: { original: s } }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild>
            <Button variant="ghost" size="icon" aria-label={`Actions for ${s.full_name}`} onClick={(e) => e.stopPropagation()}>
              <MoreHorizontal />
            </Button>
          </DropdownMenuTrigger>
          <DropdownMenuContent align="end" className="w-52">
            {can('staff.update') && <DropdownMenuItem onSelect={() => { setEditing(s); setFormOpen(true) }}><Pencil /> Edit</DropdownMenuItem>}
            {can('roles.manage') && <DropdownMenuItem onSelect={() => setPermissionsFor(s.id)}><ShieldPlus /> Direct permissions</DropdownMenuItem>}
            {can('staff.reset_password') && !s.is_self && <DropdownMenuItem onSelect={() => { setResetTarget(s); setSendEmail(true) }}><KeyRound /> Reset password</DropdownMenuItem>}
            {can('staff.deactivate') && !s.is_self && (
              <>
                <DropdownMenuSeparator />
                {s.status === 'active' ? (
                  <DropdownMenuItem variant="destructive" onSelect={() => { setStatusTarget(s); setReason(''); setNewStatus('inactive') }}><UserX /> Deactivate</DropdownMenuItem>
                ) : (
                  <DropdownMenuItem onSelect={() => { setStatusTarget(s); setReason('') }}><UserCheck /> Reactivate</DropdownMenuItem>
                )}
              </>
            )}
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ], [can])

  const confirmStatus = () =>
    statusTarget &&
    setStatus.mutate(
      { id: statusTarget.id, status: deactivating ? newStatus : 'active', reason: reason || undefined },
      {
        onSuccess: (s) => { toast.success(`${s.full_name} is now ${s.status}.`); setStatusTarget(null) },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    )

  const confirmReset = () =>
    resetTarget &&
    resetPassword.mutate(
      { id: resetTarget.id, sendEmail },
      {
        onSuccess: (res) => { toast.success(res.message); setTempPassword({ value: res.temporary_password, name: resetTarget.full_name }); setResetTarget(null) },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    )

  return (
    <>
      <PageHeader
        title="Staff Management"
        description="MHO personnel accounts. Deactivate accounts instead of deleting them so their history stays in the audit trail."
        actions={
          <RequirePermission permission="staff.create">
            <Button onClick={() => { setEditing(null); setFormOpen(true) }}><Plus /> Add staff</Button>
          </RequirePermission>
        }
      />

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Search name, email, employee ID…" />
        <SelectFilter label="Department" value={params.department_id} onChange={(v) => setParams({ department_id: v })} options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))} />
        <SelectFilter label="Role" value={params.role} onChange={(v) => setParams({ role: v })} options={(roles.data ?? []).filter((r) => r.name !== 'citizen').map((r) => ({ value: r.name, label: r.label }))} />
        <SelectFilter label="Status" value={params.status} onChange={(v) => setParams({ status: v })} options={['active', 'inactive', 'suspended'].map((s) => ({ value: s, label: humanize(s) }))} />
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
        empty={{ icon: Users, title: 'No staff accounts found', description: 'Adjust the filters or add a new staff account.' }}
      />

      <StaffFormSheet
        open={formOpen}
        onOpenChange={setFormOpen}
        staff={editing}
        onCreated={(s, pwd) => pwd && setTempPassword({ value: pwd, name: s.full_name })}
      />

      <ConfirmDialog
        open={!!statusTarget}
        onOpenChange={(v) => !v && setStatusTarget(null)}
        title={deactivating ? `Deactivate ${statusTarget?.full_name}?` : `Reactivate ${statusTarget?.full_name}?`}
        description={deactivating ? 'They will be signed out immediately and cannot sign in until reactivated.' : 'They will be able to sign in again. Failed-login locks are cleared.'}
        confirmLabel={deactivating ? 'Deactivate' : 'Reactivate'}
        destructive={deactivating}
        loading={setStatus.isPending}
        onConfirm={confirmStatus}
      >
        {deactivating && (
          <div className="grid gap-4">
            <Field id="new-status" label="New status">
              <Select id="new-status" value={newStatus} onChange={(e) => setNewStatus(e.target.value as 'inactive' | 'suspended')}>
                <option value="inactive">Inactive (e.g. resigned, transferred)</option>
                <option value="suspended">Suspended (temporary)</option>
              </Select>
            </Field>
            <Field id="status-reason" label="Reason (optional)">
              <Textarea id="status-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} />
            </Field>
          </div>
        )}
      </ConfirmDialog>

      <ConfirmDialog
        open={!!resetTarget}
        onOpenChange={(v) => !v && setResetTarget(null)}
        title={`Reset password of ${resetTarget?.full_name}?`}
        description="A temporary password will be generated. Their current sessions end, and they must set a new password on the next sign-in."
        confirmLabel="Reset password"
        loading={resetPassword.isPending}
        onConfirm={confirmReset}
      >
        <label className="flex items-center gap-2 text-sm">
          <Checkbox checked={sendEmail} onChange={(e) => setSendEmail(e.target.checked)} /> Also email the temporary password to {resetTarget?.email}
        </label>
      </ConfirmDialog>

      <TemporaryPasswordDialog value={tempPassword?.value ?? null} name={tempPassword?.name ?? ''} onClose={() => setTempPassword(null)} />
      <StaffPermissionsDialog staffId={permissionsFor} onClose={() => setPermissionsFor(null)} />
    </>
  )
}
