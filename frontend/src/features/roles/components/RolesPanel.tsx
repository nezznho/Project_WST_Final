import { Lock, Plus, Save, ShieldCheck, Trash2, Users } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { EmptyState } from '@/components/common/EmptyState'
import { Field } from '@/components/common/Field'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermission } from '@/hooks/usePermission'
import { getErrorMessage } from '@/lib/http'
import { cn } from '@/lib/utils'
import { usePermissionCatalog, useRoleMutations, useRoles } from '../hooks'
import { PermissionMatrix } from './PermissionMatrix'

export function RolesPanel() {
  const roles = useRoles()
  const catalog = usePermissionCatalog()
  const { create, remove, syncPermissions } = useRoleMutations()
  const { can } = usePermission()
  const canManage = can('roles.manage')

  const [selectedId, setSelectedId] = useState<number | null>(null)
  const [draft, setDraft] = useState<Set<string>>(new Set())
  const [createOpen, setCreateOpen] = useState(false)
  const [deleteOpen, setDeleteOpen] = useState(false)
  const [form, setForm] = useState({ name: '', description: '' })

  const selected = roles.data?.find((r) => r.id === selectedId) ?? roles.data?.[0]

  useEffect(() => {
    if (selected) setDraft(new Set(selected.permissions))
  }, [selected])

  const dirty = useMemo(() => {
    if (!selected) return false
    const original = new Set(selected.permissions)
    return original.size !== draft.size || [...draft].some((p) => !original.has(p))
  }, [draft, selected])

  const toggle = (permission: string, checked: boolean) =>
    setDraft((prev) => {
      const next = new Set(prev)
      if (checked) next.add(permission)
      else next.delete(permission)
      return next
    })

  const save = () =>
    selected &&
    syncPermissions.mutate(
      { id: selected.id, permissions: [...draft] },
      { onSuccess: () => toast.success(`Permissions of "${selected.label}" saved.`), onError: (e) => toast.error(getErrorMessage(e)) },
    )

  const submitCreate = () =>
    create.mutate(
      { name: form.name, description: form.description || undefined },
      {
        onSuccess: (role) => {
          toast.success(`Role "${role.label}" created.`)
          setCreateOpen(false)
          setForm({ name: '', description: '' })
          setSelectedId(role.id)
        },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    )

  if (roles.isLoading || catalog.isLoading) return <Skeleton className="h-96" />

  return (
    <div className="grid gap-4 lg:grid-cols-[18rem_1fr]">
      <Card className="h-fit">
        <CardHeader className="flex-row items-center justify-between pb-2">
          <CardTitle>Roles</CardTitle>
          <RequirePermission permission="roles.manage">
            <Button size="sm" variant="outline" onClick={() => setCreateOpen(true)}>
              <Plus /> New
            </Button>
          </RequirePermission>
        </CardHeader>
        <ul className="px-2 pb-2">
          {roles.data?.map((role) => (
            <li key={role.id}>
              <button
                type="button"
                onClick={() => setSelectedId(role.id)}
                className={cn('flex w-full cursor-pointer items-center gap-3 rounded-lg px-3 py-2.5 text-left hover:bg-accent', selected?.id === role.id && 'bg-accent')}
              >
                <ShieldCheck className="size-4 shrink-0 text-primary" aria-hidden />
                <span className="min-w-0 flex-1">
                  <span className="block truncate text-sm font-medium">{role.label}</span>
                  <span className="flex items-center gap-1 text-xs text-muted-foreground">
                    <Users className="size-3" aria-hidden /> {role.users_count} users · {role.permissions.length} permissions
                  </span>
                </span>
                {role.is_system && <Badge variant="neutral">System</Badge>}
              </button>
            </li>
          ))}
        </ul>
      </Card>

      {selected ? (
        <Card>
          <CardHeader className="flex-row flex-wrap items-start justify-between gap-3">
            <div>
              <CardTitle className="flex items-center gap-2">
                {selected.label}
                {selected.is_locked && <Lock className="size-4 text-muted-foreground" aria-label="Locked" />}
              </CardTitle>
              <CardDescription className="mt-1">{selected.description ?? 'No description.'}</CardDescription>
            </div>
            {canManage && (
              <div className="flex gap-2">
                {!selected.is_system && (
                  <Button variant="outline" size="sm" onClick={() => setDeleteOpen(true)}>
                    <Trash2 /> Delete
                  </Button>
                )}
                {!selected.is_locked && (
                  <Button size="sm" onClick={save} disabled={!dirty || syncPermissions.isPending}>
                    <Save /> Save permissions
                  </Button>
                )}
              </div>
            )}
          </CardHeader>
          <CardContent>
            {selected.is_locked && (
              <p className="mb-3 rounded-lg bg-muted px-3 py-2 text-sm text-muted-foreground">
                The Super Admin role's permissions are fixed by the system. It has every permission except confidential program access (least privilege).
              </p>
            )}
            <PermissionMatrix groups={catalog.data ?? []} selected={draft} onToggle={toggle} disabled={!canManage || selected.is_locked} />
          </CardContent>
        </Card>
      ) : (
        <Card><EmptyState title="No roles" /></Card>
      )}

      <Dialog open={createOpen} onOpenChange={setCreateOpen}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>New role</DialogTitle>
          </DialogHeader>
          <div className="space-y-4">
            <Field id="role-name" label="Role name" required hint="Lowercase with underscores, e.g. program_coordinator">
              <Input id="role-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field id="role-description" label="Description">
              <Textarea id="role-description" value={form.description} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setCreateOpen(false)}>Cancel</Button>
            <Button onClick={submitCreate} disabled={!form.name.trim() || create.isPending}>Create role</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      <ConfirmDialog
        open={deleteOpen}
        onOpenChange={setDeleteOpen}
        title={`Delete role "${selected?.label}"?`}
        description="Users must be moved to another role first. This cannot be undone."
        confirmLabel="Delete role"
        destructive
        loading={remove.isPending}
        onConfirm={() =>
          selected &&
          remove.mutate(selected.id, {
            onSuccess: () => {
              toast.success('Role deleted.')
              setDeleteOpen(false)
              setSelectedId(null)
            },
            onError: (e) => toast.error(getErrorMessage(e)),
          })
        }
      />
    </div>
  )
}
