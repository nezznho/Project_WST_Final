import { DatabaseBackup, Download, Info, Loader2, Plus, Trash2 } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DataTable, type Column } from '@/components/common/DataTable'
import { Field } from '@/components/common/Field'
import { PageHeader } from '@/components/common/PageHeader'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription, AlertTitle } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { useListParams } from '@/hooks/useListParams'
import { formatBytes, formatDateTime } from '@/lib/format'
import { getErrorMessage, isValidationError } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { useBackupMutations, useBackups } from '../hooks'
import type { Backup } from '../types'

type PendingAction = { kind: 'create' } | { kind: 'download' | 'delete'; backup: Backup }

export function BackupsPage() {
  const { params, setParams } = useListParams({ sort: 'created_at', direction: 'desc' })
  const backups = useBackups(params)
  const { create, remove, download } = useBackupMutations()
  const [action, setAction] = useState<PendingAction | null>(null)
  const [password, setPassword] = useState('')
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const close = () => { setAction(null); setPassword(''); setPasswordError(null) }
  const onError = (e: unknown) => isValidationError(e) ? setPasswordError(e.response?.data.errors.password?.[0] ?? getErrorMessage(e)) : toast.error(getErrorMessage(e))

  const confirm = () => {
    if (!action) return
    if (action.kind === 'create') create.mutate(password, { onSuccess: (r) => { toast.success(r.message); close() }, onError })
    if (action.kind === 'download') download.mutate({ id: action.backup.id, password }, { onSuccess: () => { toast.success('Download started.'); close() }, onError })
    if (action.kind === 'delete') remove.mutate({ id: action.backup.id, password }, { onSuccess: () => { toast.success('Backup deleted.'); close() }, onError })
  }

  const columns = useMemo<Column<Backup>[]>(() => [
    { id: 'created_at', header: 'Started', enableSorting: true, cell: ({ row }) => formatDateTime(row.original.created_at) },
    { id: 'file', header: 'File', cell: ({ row }) => <span className="font-mono text-xs">{row.original.file_name ?? '—'}</span> },
    { id: 'size_bytes', header: 'Size', enableSorting: true, cell: ({ row }) => formatBytes(row.original.size_bytes) },
    { id: 'type', header: 'Type', cell: ({ row }) => humanize(row.original.type) },
    { id: 'by', header: 'By', cell: ({ row }) => row.original.created_by ?? '—' },
    { id: 'status', header: 'Status', cell: ({ row }) => (
      <span className="flex items-center gap-1.5" title={row.original.error ?? undefined}>
        {row.original.status === 'running' && <Loader2 className="size-3.5 animate-spin text-muted-foreground" />}
        <StatusBadge status={row.original.status} />
      </span>
    ) },
    { id: 'actions', header: () => <span className="sr-only">Actions</span>, cell: ({ row: { original: b } }) => (
      <div className="flex justify-end gap-1">
        <Button size="sm" variant="outline" disabled={b.status !== 'success'} onClick={() => setAction({ kind: 'download', backup: b })}><Download /> Download</Button>
        <Button size="icon" variant="ghost" disabled={b.status === 'running'} onClick={() => setAction({ kind: 'delete', backup: b })} aria-label="Delete backup"><Trash2 /></Button>
      </div>
    ) },
  ], [])

  const titles = { create: 'Create a database backup', download: 'Download backup', delete: 'Delete backup' }
  const pending = create.isPending || remove.isPending || download.isPending

  return (
    <>
      <PageHeader title="Backup and Recovery" description="Database backups are created in the background. A backup also runs every day at 1:00 AM."
        actions={<Button onClick={() => setAction({ kind: 'create' })}><Plus /> Create backup</Button>} />

      <Alert variant="info" className="mb-4">
        <Info />
        <div>
          <AlertTitle>Restoring is a manual, authorized step</AlertTitle>
          <AlertDescription>
            Restore is intentionally not available in the app. Follow "Restoring a backup" in the project README, with approval from the MHO head.
            Backups run on the queue, so <code className="rounded bg-sky-100 px-1">php artisan queue:work</code> must be running.
          </AlertDescription>
        </div>
      </Alert>

      <DataTable columns={columns} page={backups.data} isLoading={backups.isLoading} isFetching={backups.isFetching}
        sort={params.sort} direction={params.direction as 'asc' | 'desc'} onSortChange={(sort, direction) => setParams({ sort, direction })}
        onPageChange={(page) => setParams({ page })} empty={{ icon: DatabaseBackup, title: 'No backups yet', description: 'Create the first backup with the button above.' }} />

      <ConfirmDialog
        open={!!action}
        onOpenChange={(v) => !v && close()}
        title={action ? titles[action.kind] : ''}
        description={action?.kind === 'delete' ? `The file ${action.backup.file_name ?? ''} will be removed permanently.` : 'For security, confirm your password to continue.'}
        confirmLabel={action?.kind === 'delete' ? 'Delete backup' : action?.kind === 'download' ? 'Download' : 'Start backup'}
        destructive={action?.kind === 'delete'}
        disabled={!password}
        loading={pending}
        onConfirm={confirm}
      >
        <Field id="confirm-password" label="Your password" required error={passwordError ?? undefined}>
          <Input id="confirm-password" type="password" autoComplete="current-password" value={password} onChange={(e) => { setPassword(e.target.value); setPasswordError(null) }}
            onKeyDown={(e) => e.key === 'Enter' && password && confirm()} autoFocus />
        </Field>
      </ConfirmDialog>
    </>
  )
}
