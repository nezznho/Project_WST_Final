import { Pencil, Plus } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { Field } from '@/components/common/Field'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Dialog, DialogContent, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Textarea } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { getErrorMessage, isValidationError } from '@/lib/http'
import { useDepartmentMutations, useDepartments } from '../hooks'
import type { Department, DepartmentPayload } from '../types'

const EMPTY: DepartmentPayload = { code: '', name: '', description: '', is_active: true }

export function DepartmentsPanel() {
  const departments = useDepartments()
  const { create, update } = useDepartmentMutations()
  const [editing, setEditing] = useState<Department | 'new' | null>(null)
  const [form, setForm] = useState<DepartmentPayload>(EMPTY)
  const [errors, setErrors] = useState<Record<string, string[]>>({})

  const open = (dept: Department | 'new') => {
    setEditing(dept)
    setErrors({})
    setForm(dept === 'new' ? EMPTY : { code: dept.code, name: dept.name, description: dept.description ?? '', is_active: dept.is_active })
  }

  const submit = () => {
    const options = {
      onSuccess: () => {
        toast.success(editing === 'new' ? 'Department added.' : 'Department updated.')
        setEditing(null)
      },
      onError: (e: unknown) => (isValidationError(e) ? setErrors(e.response!.data.errors) : toast.error(getErrorMessage(e))),
    }
    if (editing === 'new') create.mutate(form, options)
    else if (editing) update.mutate({ id: editing.id, ...form }, options)
  }

  return (
    <>
      <div className="mb-3 flex items-center justify-between">
        <p className="text-sm text-muted-foreground">Departments are configurable. Deactivate a unit instead of deleting it so its history stays intact.</p>
        <RequirePermission permission="departments.manage">
          <Button size="sm" onClick={() => open('new')}>
            <Plus /> Add department
          </Button>
        </RequirePermission>
      </div>
      <Card className="overflow-hidden">
        {departments.isLoading ? (
          <Skeleton className="m-4 h-64" />
        ) : (
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Code</TableHead>
                <TableHead>Name</TableHead>
                <TableHead>Description</TableHead>
                <TableHead className="text-right">Active staff</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="w-12"><span className="sr-only">Actions</span></TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {departments.data?.map((d) => (
                <TableRow key={d.id}>
                  <TableCell className="font-mono text-xs">{d.code}</TableCell>
                  <TableCell className="font-medium">{d.name}</TableCell>
                  <TableCell className="max-w-sm truncate text-muted-foreground">{d.description}</TableCell>
                  <TableCell className="text-right tabular-nums">{d.staff_count}</TableCell>
                  <TableCell><StatusBadge status={d.is_active ? 'active' : 'inactive'} /></TableCell>
                  <TableCell>
                    <RequirePermission permission="departments.manage">
                      <Button variant="ghost" size="icon" onClick={() => open(d)} aria-label={`Edit ${d.name}`}>
                        <Pencil />
                      </Button>
                    </RequirePermission>
                  </TableCell>
                </TableRow>
              ))}
            </TableBody>
          </Table>
        )}
      </Card>

      <Dialog open={editing !== null} onOpenChange={(v) => !v && setEditing(null)}>
        <DialogContent>
          <DialogHeader>
            <DialogTitle>{editing === 'new' ? 'Add department' : 'Edit department'}</DialogTitle>
          </DialogHeader>
          <div className="grid gap-4 sm:grid-cols-[8rem_1fr]">
            <Field id="dept-code" label="Code" required error={errors.code?.[0]}>
              <Input id="dept-code" value={form.code} maxLength={20} onChange={(e) => setForm({ ...form, code: e.target.value.toUpperCase() })} />
            </Field>
            <Field id="dept-name" label="Name" required error={errors.name?.[0]}>
              <Input id="dept-name" value={form.name} onChange={(e) => setForm({ ...form, name: e.target.value })} />
            </Field>
            <Field id="dept-desc" label="Description" className="sm:col-span-2" error={errors.description?.[0]}>
              <Textarea id="dept-desc" value={form.description ?? ''} onChange={(e) => setForm({ ...form, description: e.target.value })} />
            </Field>
            <label className="flex items-center gap-3 text-sm sm:col-span-2">
              <Switch checked={form.is_active} onCheckedChange={(v) => setForm({ ...form, is_active: v })} /> Active
            </label>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button onClick={submit} disabled={create.isPending || update.isPending}>Save</Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  )
}
