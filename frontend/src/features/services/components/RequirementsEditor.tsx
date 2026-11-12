import { ArrowDown, ArrowUp, Check, Pencil, Plus, Trash2, X } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { EmptyState } from '@/components/common/EmptyState'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Checkbox } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { usePermission } from '@/hooks/usePermission'
import { getErrorMessage } from '@/lib/http'
import { useService, useServiceMutations } from '../hooks'
import type { Requirement } from '../types'

/** Add, edit, remove and reorder the requirements of one service. */
export function RequirementsEditor({ serviceId, onClose }: { serviceId: number | null; onClose: () => void }) {
  const service = useService(serviceId)
  const { addRequirement, updateRequirement, removeRequirement, reorder } = useServiceMutations()
  const { can } = usePermission()
  const canManage = can('services.manage')
  const [draft, setDraft] = useState({ name: '', is_mandatory: true })
  const [editing, setEditing] = useState<{ id: number; name: string; is_mandatory: boolean } | null>(null)

  const items = service.data?.requirements ?? []
  const onError = (e: unknown) => toast.error(getErrorMessage(e))
  const refetch = () => service.refetch()

  const add = () =>
    serviceId && draft.name.trim() &&
    addRequirement.mutate({ serviceId, name: draft.name.trim(), is_mandatory: draft.is_mandatory }, {
      onSuccess: () => { setDraft({ name: '', is_mandatory: true }); refetch() }, onError,
    })

  const move = (index: number, delta: number) => {
    if (!serviceId) return
    const ids = items.map((r) => r.id)
    const [moved] = ids.splice(index, 1)
    ids.splice(index + delta, 0, moved)
    reorder.mutate({ serviceId, ids }, { onSuccess: refetch, onError })
  }

  const saveEdit = (r: Requirement) =>
    serviceId && editing &&
    updateRequirement.mutate({ serviceId, id: r.id, name: editing.name, is_mandatory: editing.is_mandatory, description: r.description }, {
      onSuccess: () => { setEditing(null); refetch() }, onError,
    })

  return (
    <Sheet open={!!serviceId} onOpenChange={(v) => !v && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Requirements{service.data ? `: ${service.data.name}` : ''}</SheetTitle>
          <SheetDescription>Shown to applicants in this order. Changes are saved right away and audit-logged.</SheetDescription>
        </SheetHeader>
        <SheetBody>
          {service.isLoading ? (
            <Skeleton className="h-48" />
          ) : items.length === 0 ? (
            <EmptyState title="No requirements yet" description="Add the documents or conditions applicants must meet." />
          ) : (
            <ol className="space-y-2">
              {items.map((r, i) => (
                <li key={r.id} className="flex items-center gap-2 rounded-lg border bg-card p-2.5">
                  <span className="w-6 text-center text-sm text-muted-foreground tabular-nums">{i + 1}</span>
                  {editing?.id === r.id ? (
                    <>
                      <Input value={editing.name} onChange={(e) => setEditing({ ...editing, name: e.target.value })} className="h-8 flex-1" aria-label="Requirement name" autoFocus />
                      <label className="flex items-center gap-1 text-xs"><Checkbox checked={editing.is_mandatory} onChange={(e) => setEditing({ ...editing, is_mandatory: e.target.checked })} /> Required</label>
                      <Button size="icon" variant="ghost" onClick={() => saveEdit(r)} aria-label="Save"><Check /></Button>
                      <Button size="icon" variant="ghost" onClick={() => setEditing(null)} aria-label="Cancel"><X /></Button>
                    </>
                  ) : (
                    <>
                      <span className="flex-1 text-sm">{r.name}</span>
                      {r.is_mandatory ? <Badge variant="secondary">Required</Badge> : <Badge variant="outline">Optional</Badge>}
                      {canManage && (
                        <span className="flex">
                          <Button size="icon" variant="ghost" disabled={i === 0 || reorder.isPending} onClick={() => move(i, -1)} aria-label="Move up"><ArrowUp /></Button>
                          <Button size="icon" variant="ghost" disabled={i === items.length - 1 || reorder.isPending} onClick={() => move(i, 1)} aria-label="Move down"><ArrowDown /></Button>
                          <Button size="icon" variant="ghost" onClick={() => setEditing({ id: r.id, name: r.name, is_mandatory: r.is_mandatory })} aria-label="Edit"><Pencil /></Button>
                          <Button size="icon" variant="ghost" onClick={() => serviceId && removeRequirement.mutate({ serviceId, id: r.id }, { onSuccess: refetch, onError })} aria-label="Remove"><Trash2 /></Button>
                        </span>
                      )}
                    </>
                  )}
                </li>
              ))}
            </ol>
          )}

          {canManage && (
            <div className="mt-4 flex flex-wrap items-center gap-2 rounded-lg border border-dashed p-3">
              <Input value={draft.name} onChange={(e) => setDraft({ ...draft, name: e.target.value })} onKeyDown={(e) => e.key === 'Enter' && add()} placeholder="New requirement, e.g. Valid ID" className="min-w-48 flex-1" aria-label="New requirement" />
              <label className="flex items-center gap-1.5 text-sm"><Checkbox checked={draft.is_mandatory} onChange={(e) => setDraft({ ...draft, is_mandatory: e.target.checked })} /> Required</label>
              <Button onClick={add} disabled={!draft.name.trim() || addRequirement.isPending}><Plus /> Add</Button>
            </div>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
