import { zodResolver } from '@hookform/resolvers/zod'
import { Megaphone, MoreHorizontal, Pencil, Plus, Send, Trash2, Undo2 } from 'lucide-react'
import { useEffect, useMemo, useState } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { Field } from '@/components/common/Field'
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { DropdownMenu, DropdownMenuContent, DropdownMenuItem, DropdownMenuTrigger } from '@/components/ui/dropdown-menu'
import { Checkbox, Select, Textarea } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useListParams } from '@/hooks/useListParams'
import { handleFormError } from '@/lib/api'
import { formatDateTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { useAnnouncementMutations, useAnnouncements } from '../hooks'
import type { Announcement } from '../types'

const schema = z
  .object({
    title: z.string().trim().min(3, 'At least 3 characters').max(255),
    body: z.string().trim().min(5, 'Write the announcement').max(5000),
    audience: z.enum(['all', 'staff', 'citizens']),
    priority: z.enum(['low', 'normal', 'high']),
    publish_at: z.string().optional(),
    expires_at: z.string().optional(),
    is_published: z.boolean(),
  })
  .refine((v) => !v.publish_at || !v.expires_at || v.expires_at > v.publish_at, { path: ['expires_at'], message: 'Must be after the publish date' })
type FormValues = z.infer<typeof schema>

/** ISO -> value for <input type="datetime-local"> */
const toLocal = (iso: string | null) => (iso ? new Date(new Date(iso).getTime() - new Date().getTimezoneOffset() * 60000).toISOString().slice(0, 16) : '')

export function AnnouncementsPanel() {
  const { params, setParams, reset } = useListParams({ sort: 'created_at', direction: 'desc' })
  const { tab: _t, ...apiParams } = params
  void _t
  const list = useAnnouncements(apiParams)
  const { create, update, remove, publish } = useAnnouncementMutations()
  const [editing, setEditing] = useState<Announcement | 'new' | null>(null)
  const [deleting, setDeleting] = useState<Announcement | null>(null)
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })
  const e = form.formState.errors

  useEffect(() => {
    if (!editing) return
    form.reset(editing === 'new'
      ? { title: '', body: '', audience: 'all', priority: 'normal', publish_at: '', expires_at: '', is_published: false }
      : { title: editing.title, body: editing.body, audience: editing.audience, priority: editing.priority, publish_at: toLocal(editing.publish_at), expires_at: toLocal(editing.expires_at), is_published: editing.is_published })
  }, [editing, form])

  const onSubmit = form.handleSubmit((v) => {
    const body = { ...v, publish_at: v.publish_at ? new Date(v.publish_at).toISOString() : null, expires_at: v.expires_at ? new Date(v.expires_at).toISOString() : null }
    const opts = { onSuccess: () => { toast.success('Announcement saved.'); setEditing(null) }, onError: (err: unknown) => handleFormError(form, err) }
    if (editing === 'new') create.mutate(body, opts)
    else if (editing) update.mutate({ id: editing.id, ...body }, opts)
  })

  const columns = useMemo<Column<Announcement>[]>(() => [
    { id: 'title', header: 'Title', enableSorting: true, cell: ({ row }) => <span><span className="font-medium">{row.original.title}</span><span className="block max-w-md truncate text-xs text-muted-foreground">{row.original.body}</span></span> },
    { id: 'audience', header: 'Audience', cell: ({ row }) => humanize(row.original.audience) },
    { id: 'priority', header: 'Priority', cell: ({ row }) => <Badge variant={row.original.priority === 'high' ? 'danger' : row.original.priority === 'low' ? 'neutral' : 'secondary'}>{humanize(row.original.priority)}</Badge> },
    { id: 'publish_at', header: 'Schedule', enableSorting: true, cell: ({ row }) => <span className="text-xs">{row.original.publish_at ? formatDateTime(row.original.publish_at) : 'Immediately'}<span className="block text-muted-foreground">{row.original.expires_at ? `until ${formatDateTime(row.original.expires_at)}` : 'No expiry'}</span></span> },
    { id: 'state', header: 'State', cell: ({ row }) => <StatusBadge status={row.original.state} /> },
    {
      id: 'actions', header: () => <span className="sr-only">Actions</span>, size: 48,
      cell: ({ row: { original: a } }) => (
        <DropdownMenu>
          <DropdownMenuTrigger asChild><Button variant="ghost" size="icon" aria-label={`Actions for ${a.title}`}><MoreHorizontal /></Button></DropdownMenuTrigger>
          <DropdownMenuContent align="end">
            <DropdownMenuItem onSelect={() => setEditing(a)}><Pencil /> Edit</DropdownMenuItem>
            <DropdownMenuItem onSelect={() => publish.mutate({ id: a.id, value: !a.is_published }, { onSuccess: () => toast.success(a.is_published ? 'Unpublished.' : 'Published.'), onError: (err) => toast.error(getErrorMessage(err)) })}>
              {a.is_published ? <><Undo2 /> Unpublish</> : <><Send /> Publish</>}
            </DropdownMenuItem>
            <DropdownMenuItem variant="destructive" onSelect={() => setDeleting(a)}><Trash2 /> Delete</DropdownMenuItem>
          </DropdownMenuContent>
        </DropdownMenu>
      ),
    },
  ], [publish])

  return (
    <>
      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Search announcements…" />
        <SelectFilter label="State" value={params.state} onChange={(v) => setParams({ state: v })} options={['draft', 'scheduled', 'live', 'expired'].map((s) => ({ value: s, label: humanize(s) }))} />
        <SelectFilter label="Audience" value={params.audience} onChange={(v) => setParams({ audience: v })} options={['all', 'staff', 'citizens'].map((s) => ({ value: s, label: humanize(s) }))} />
        <Button className="ml-auto" onClick={() => setEditing('new')}><Plus /> New announcement</Button>
      </FilterBar>
      <DataTable columns={columns} page={list.data} isLoading={list.isLoading} isFetching={list.isFetching}
        sort={params.sort} direction={params.direction as 'asc' | 'desc'} onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })} empty={{ icon: Megaphone, title: 'No announcements' }} />

      <Sheet open={!!editing} onOpenChange={(v) => !v && setEditing(null)}>
        <SheetContent>
          <SheetHeader>
            <SheetTitle>{editing === 'new' ? 'New announcement' : 'Edit announcement'}</SheetTitle>
            <SheetDescription>Leave "publish at" empty to show it as soon as it is published.</SheetDescription>
          </SheetHeader>
          <form id="announcement-form" onSubmit={onSubmit} noValidate className="contents">
            <SheetBody className="grid gap-4 sm:grid-cols-2">
              <Field id="a-title" label="Title" required error={e.title?.message} className="sm:col-span-2"><Input id="a-title" {...form.register('title')} /></Field>
              <Field id="a-body" label="Message" required error={e.body?.message} className="sm:col-span-2"><Textarea id="a-body" rows={7} {...form.register('body')} /></Field>
              <Field id="a-audience" label="Audience"><Select id="a-audience" {...form.register('audience')}><option value="all">Everyone</option><option value="staff">Staff only</option><option value="citizens">Citizens only</option></Select></Field>
              <Field id="a-priority" label="Priority"><Select id="a-priority" {...form.register('priority')}><option value="low">Low</option><option value="normal">Normal</option><option value="high">High</option></Select></Field>
              <Field id="a-publish" label="Publish at"><Input id="a-publish" type="datetime-local" {...form.register('publish_at')} /></Field>
              <Field id="a-expires" label="Expires at" error={e.expires_at?.message}><Input id="a-expires" type="datetime-local" {...form.register('expires_at')} /></Field>
              <label className="flex items-center gap-2 text-sm sm:col-span-2"><Checkbox {...form.register('is_published')} /> Published (visible to the audience within the schedule)</label>
            </SheetBody>
          </form>
          <SheetFooter>
            <Button variant="outline" onClick={() => setEditing(null)}>Cancel</Button>
            <Button type="submit" form="announcement-form" disabled={create.isPending || update.isPending}>Save</Button>
          </SheetFooter>
        </SheetContent>
      </Sheet>

      <ConfirmDialog open={!!deleting} onOpenChange={(v) => !v && setDeleting(null)} title={`Delete "${deleting?.title}"?`} description="The announcement is removed from all audiences (kept as a soft-deleted record)."
        confirmLabel="Delete" destructive loading={remove.isPending}
        onConfirm={() => deleting && remove.mutate(deleting.id, { onSuccess: () => { toast.success('Announcement deleted.'); setDeleting(null) }, onError: (err) => toast.error(getErrorMessage(err)) })} />
    </>
  )
}
