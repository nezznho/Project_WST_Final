import { useState } from 'react'
import { toast } from 'sonner'
import { ConfirmDialog } from '@/components/common/ConfirmDialog'
import { Field } from '@/components/common/Field'
import { Textarea } from '@/components/ui/form-controls'
import { getErrorMessage } from '@/lib/http'
import { usePatientMutations } from '../hooks'

export interface VerifyTarget {
  id: number
  patient_code: string
  decision: 'verified' | 'rejected'
}

/** Approve or reject a pending registration (a reason is required to reject). */
export function VerifyPatientDialog({ target, onClose }: { target: VerifyTarget | null; onClose: () => void }) {
  const { verify } = usePatientMutations()
  const [remarks, setRemarks] = useState('')
  const rejecting = target?.decision === 'rejected'

  const confirm = () =>
    target &&
    verify.mutate(
      { id: target.id, status: target.decision, remarks: remarks || undefined },
      {
        onSuccess: () => {
          toast.success(`${target.patient_code} ${rejecting ? 'rejected' : 'verified'}.`)
          setRemarks('')
          onClose()
        },
        onError: (e) => toast.error(getErrorMessage(e)),
      },
    )

  return (
    <ConfirmDialog
      open={!!target}
      onOpenChange={(v) => { if (!v) { setRemarks(''); onClose() } }}
      title={rejecting ? `Reject registration ${target?.patient_code}?` : `Verify registration ${target?.patient_code}?`}
      description={rejecting ? 'The registrant will be notified that the registration was not accepted.' : 'The patient record becomes active and the Patient ID can be used for services.'}
      confirmLabel={rejecting ? 'Reject' : 'Verify'}
      destructive={rejecting}
      disabled={rejecting && remarks.trim().length < 3}
      loading={verify.isPending}
      onConfirm={confirm}
    >
      <Field id="verify-remarks" label={rejecting ? 'Reason for rejection' : 'Remarks (optional)'} required={rejecting}>
        <Textarea id="verify-remarks" value={remarks} onChange={(e) => setRemarks(e.target.value)} maxLength={255} placeholder={rejecting ? 'e.g. Duplicate registration' : ''} />
      </Field>
    </ConfirmDialog>
  )
}
