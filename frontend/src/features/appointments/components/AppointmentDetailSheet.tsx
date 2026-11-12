import { Ban } from 'lucide-react'
import { useState } from 'react'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { DetailItem, Field } from '@/components/common/Field'
import { MaskedText } from '@/components/common/MaskedText'
import { StatusBadge } from '@/components/common/StatusBadge'
import { Button } from '@/components/ui/button'
import { Textarea } from '@/components/ui/form-controls'
import { Sheet, SheetBody, SheetContent, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { Skeleton } from '@/components/ui/skeleton'
import { formatDate, formatDateTime, formatTime } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { humanize } from '@/lib/utils'
import { useAppointment, useCancelAppointment } from '../hooks'

const CANCELLABLE = ['pending', 'approved', 'rescheduled']

export function AppointmentDetailSheet({ id, onClose }: { id: number | null; onClose: () => void }) {
  const appointment = useAppointment(id)
  const cancel = useCancelAppointment()
  const [cancelOpen, setCancelOpen] = useState(false)
  const [reason, setReason] = useState('')
  const a = appointment.data

  const confirmCancel = () =>
    a && cancel.mutate({ id: a.id, reason }, {
      onSuccess: () => { toast.success(`Appointment ${a.reference_no} cancelled.`); setCancelOpen(false); setReason(''); appointment.refetch() },
      onError: (e) => toast.error(getErrorMessage(e)),
    })

  return (
    <Sheet open={!!id} onOpenChange={(v) => !v && onClose()}>
      <SheetContent className="max-w-md">
        <SheetHeader>
          <SheetTitle>Appointment {a?.reference_no}</SheetTitle>
        </SheetHeader>
        <SheetBody>
          {appointment.isLoading || !a ? (
            <Skeleton className="h-64" />
          ) : (
            <dl className="grid grid-cols-2 gap-4">
              <DetailItem label="Status"><StatusBadge status={a.status} /></DetailItem>
              <DetailItem label="Source">{humanize(a.source)}</DetailItem>
              <DetailItem label="Date">{formatDate(a.scheduled_date)}</DetailItem>
              <DetailItem label="Time">{formatTime(a.scheduled_time)}</DetailItem>
              <DetailItem label="Patient ID"><span className="font-mono">{a.patient.patient_code}</span></DetailItem>
              <DetailItem label="Patient"><MaskedText value={a.patient.masked_name} /></DetailItem>
              <DetailItem label="Service" className="col-span-2">{a.service.name}</DetailItem>
              <DetailItem label="Department">{a.service.department}</DetailItem>
              <DetailItem label="Assigned staff">{a.assigned_staff?.name}</DetailItem>
              <DetailItem label="Booked">{formatDateTime(a.created_at)}</DetailItem>
              {a.remarks && <DetailItem label="Remarks" className="col-span-2">{a.remarks}</DetailItem>}
              {a.status === 'cancelled' && (
                <>
                  <DetailItem label="Cancelled">{formatDateTime(a.cancelled_at)}{a.cancelled_by && ` by ${a.cancelled_by}`}</DetailItem>
                  <DetailItem label="Reason">{a.cancellation_reason}</DetailItem>
                </>
              )}
            </dl>
          )}
        </SheetBody>
        {a && CANCELLABLE.includes(a.status) && (
          <RequirePermission permission="appointments.cancel">
            <SheetFooter>
              <Button variant="destructive" onClick={() => setCancelOpen(true)}><Ban /> Cancel appointment</Button>
            </SheetFooter>
          </RequirePermission>
        )}
      </SheetContent>

      <ConfirmDialog
        open={cancelOpen}
        onOpenChange={setCancelOpen}
        title={`Cancel appointment ${a?.reference_no}?`}
        description="Monitoring is read-only; cancel only for valid operational reasons. The reason is saved and audit-logged."
        confirmLabel="Cancel appointment"
        destructive
        disabled={reason.trim().length < 5}
        loading={cancel.isPending}
        onConfirm={confirmCancel}
      >
        <Field id="cancel-reason" label="Reason" required hint="At least 5 characters">
          <Textarea id="cancel-reason" value={reason} onChange={(e) => setReason(e.target.value)} maxLength={255} />
        </Field>
      </ConfirmDialog>
    </Sheet>
  )
}
