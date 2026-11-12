import { FileText, Lock } from 'lucide-react'
import { DetailItem } from '@/components/common/Field'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatDateTime } from '@/lib/format'
import { cn } from '@/lib/utils'
import { useDocument } from '../hooks'

export function DocumentDetailSheet({ id, onClose }: { id: number | null; onClose: () => void }) {
  const doc = useDocument(id)
  const d = doc.data

  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && onClose()}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{d?.reference_no ?? 'Application'}</SheetTitle>
          <SheetDescription>{d?.document_label}</SheetDescription>
        </SheetHeader>
        <SheetBody className="space-y-6">
          {doc.isLoading || !d ? <Skeleton className="h-80" /> : (
            <>
              {d.is_medico_legal && (
                <Alert variant="warning"><Lock /><AlertDescription>Medico-legal application: applicant name is masked and file names and remarks are hidden.</AlertDescription></Alert>
              )}
              {['death_certificate_related', 'exhumation', 'cadaver_transfer'].includes(d.document_type) && (
                <Alert variant="info"><FileText /><AlertDescription>Only the MHO's part (tracking and referral) is handled here. Civil registry certification is done by the Municipal Civil Registrar.</AlertDescription></Alert>
              )}
              <dl className="grid grid-cols-2 gap-4">
                <DetailItem label="Status"><span className="flex flex-wrap gap-1"><StatusBadge status={d.status} />{d.is_overdue && <StatusBadge status="overdue" />}</span></DetailItem>
                <DetailItem label="Applicant">{d.applicant_name}</DetailItem>
                <DetailItem label="Patient ID">{d.patient_code && <span className="font-mono">{d.patient_code}</span>}</DetailItem>
                <DetailItem label="Service">{d.service?.name}</DetailItem>
                <DetailItem label="Submitted">{formatDateTime(d.submitted_at)}</DetailItem>
                <DetailItem label="Due">{d.due_at ? `${formatDate(d.due_at)} (${d.service?.processing_days} day target)` : '—'}</DetailItem>
                <DetailItem label="Processed by">{d.processed_by}</DetailItem>
                <DetailItem label="Approved by">{d.approved_by}</DetailItem>
                <DetailItem label="Released">{formatDateTime(d.released_at)}</DetailItem>
                {d.remarks && <DetailItem label="Remarks" className="col-span-2">{d.remarks}</DetailItem>}
              </dl>

              <section>
                <h3 className="mb-3 text-sm font-semibold">Status timeline</h3>
                <ol className="relative space-y-4 border-l pl-5">
                  {d.timeline.map((t, i) => (
                    <li key={i} className="relative">
                      <span className={cn('absolute -left-[25px] top-1 size-2.5 rounded-full ring-4 ring-card', i === d.timeline.length - 1 ? 'bg-primary' : 'bg-slate-300')} aria-hidden />
                      <StatusBadge status={t.status} />
                      <p className="mt-1 text-xs text-muted-foreground">{formatDateTime(t.at)}{t.changed_by && ` · ${t.changed_by}`}</p>
                      {t.remarks && <p className="text-sm">{t.remarks}</p>}
                    </li>
                  ))}
                </ol>
              </section>

              <section>
                <h3 className="mb-2 text-sm font-semibold">Uploaded requirements</h3>
                {d.files.length === 0 ? <p className="text-sm text-muted-foreground">No files uploaded.</p> : (
                  <ul className="divide-y rounded-lg border">
                    {d.files.map((f) => (
                      <li key={f.id} className="flex items-center gap-3 px-3 py-2 text-sm">
                        <FileText className="size-4 shrink-0 text-muted-foreground" />
                        <span className="min-w-0 flex-1">
                          <span className="block truncate">{f.requirement ?? 'Requirement'}</span>
                          <span className="block truncate text-xs text-muted-foreground">{f.original_name ?? 'File name hidden'}</span>
                        </span>
                        <span className="text-xs text-muted-foreground">{formatDate(f.uploaded_at)}</span>
                      </li>
                    ))}
                  </ul>
                )}
                <p className="mt-2 text-xs text-muted-foreground">File contents are not viewable from the admin portal.</p>
              </section>
            </>
          )}
        </SheetBody>
      </SheetContent>
    </Sheet>
  )
}
