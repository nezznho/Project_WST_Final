import { DetailItem } from '@/components/common/Field'
import { Badge } from '@/components/ui/badge'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { formatDateTime } from '@/lib/format'
import { cn, humanize } from '@/lib/utils'
import { useAuditLog } from '../hooks'

const show = (v: unknown) => (v === undefined ? '' : v === null ? 'null' : typeof v === 'object' ? JSON.stringify(v, null, 1) : String(v))

/** Side-by-side old/new value viewer for one audit entry. */
export function AuditDiffSheet({ id, onClose }: { id: number | null; onClose: () => void }) {
  const log = useAuditLog(id)
  const l = log.data
  const keys = l ? Array.from(new Set([...Object.keys(l.old_values ?? {}), ...Object.keys(l.new_values ?? {})])) : []

  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="max-w-2xl">
        <SheetHeader>
          <SheetTitle>Audit entry #{id}</SheetTitle>
          <SheetDescription>{l?.description}</SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-5">
          {log.isLoading || !l ? <Skeleton className="h-64" /> : (
            <>
              <dl className="grid grid-cols-2 gap-4">
                <DetailItem label="When">{formatDateTime(l.created_at)}</DetailItem>
                <DetailItem label="User">{l.user?.name ?? 'System'}</DetailItem>
                <DetailItem label="Action"><Badge variant="secondary">{humanize(l.action)}</Badge></DetailItem>
                <DetailItem label="Module">{humanize(l.module)}</DetailItem>
                <DetailItem label="Subject">{l.subject_type ? `${l.subject_type} #${l.subject_id}` : '—'}</DetailItem>
                <DetailItem label="IP address"><span className="font-mono">{l.ip_address}</span></DetailItem>
                <DetailItem label="User agent" className="col-span-2"><span className="text-xs text-muted-foreground">{l.user_agent}</span></DetailItem>
              </dl>
              <section>
                <h3 className="mb-2 text-sm font-semibold">Changes</h3>
                {keys.length === 0 ? <p className="text-sm text-muted-foreground">No field changes recorded for this action.</p> : (
                  <div className="rounded-lg border">
                    <Table>
                      <TableHeader><TableRow><TableHead>Field</TableHead><TableHead>Old value</TableHead><TableHead>New value</TableHead></TableRow></TableHeader>
                      <TableBody>
                        {keys.map((k) => {
                          const oldV = show(l.old_values?.[k])
                          const newV = show(l.new_values?.[k])
                          const changed = oldV !== newV
                          return (
                            <TableRow key={k}>
                              <TableCell className="font-mono text-xs">{k}</TableCell>
                              <TableCell className={cn('whitespace-pre-wrap break-all font-mono text-xs', changed && oldV && 'bg-red-50 text-red-800')}>{oldV || '—'}</TableCell>
                              <TableCell className={cn('whitespace-pre-wrap break-all font-mono text-xs', changed && newV && 'bg-emerald-50 text-emerald-800')}>{newV || '—'}</TableCell>
                            </TableRow>
                          )
                        })}
                      </TableBody>
                    </Table>
                  </div>
                )}
                <p className="mt-2 text-xs text-muted-foreground">Sensitive values (passwords, diagnoses, results, PhilHealth no.) are stored as [REDACTED].</p>
              </section>
            </>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
