import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field } from '@/components/common/Field'
import { Button } from '@/components/ui/button'
import { Select } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { handleFormError } from '@/lib/api'
import { useBarangays, usePatientMutations } from '../hooks'
import type { PatientProfile } from '../types'

const opt = z.string().trim().optional()
const schema = z.object({
  first_name: z.string().trim().min(1, 'Required'),
  middle_name: opt,
  last_name: z.string().trim().min(1, 'Required'),
  suffix: opt,
  sex: z.enum(['male', 'female']),
  birthdate: z.string().min(1, 'Required').refine((d) => new Date(d) <= new Date(), 'Cannot be in the future'),
  civil_status: opt,
  contact_number: z.string().trim().regex(/^(09\d{9})?$/, 'Use 11 digits starting with 09').optional(),
  email: z.string().trim().email('Enter a valid email').optional().or(z.literal('')),
  barangay: z.string().min(1, 'Required'),
  purok_street: opt,
  philhealth_no: opt,
})
type FormValues = z.infer<typeof schema>

/** Edit demographics only. Clinical records are never edited from the admin portal. */
export function EditPatientSheet({ patient, open, onOpenChange }: { patient: PatientProfile; open: boolean; onOpenChange: (v: boolean) => void }) {
  const barangays = useBarangays()
  const { update } = usePatientMutations()
  const form = useForm<FormValues>({ resolver: zodResolver(schema) })
  const e = form.formState.errors

  useEffect(() => {
    if (open) {
      form.reset({
        first_name: patient.first_name, middle_name: patient.middle_name ?? '', last_name: patient.last_name, suffix: patient.suffix ?? '',
        sex: patient.sex, birthdate: patient.birthdate, civil_status: patient.civil_status ?? '', contact_number: patient.contact_number ?? '',
        email: patient.email ?? '', barangay: patient.barangay, purok_street: patient.purok_street ?? '', philhealth_no: patient.philhealth_no ?? '',
      })
    }
  }, [open, patient, form])

  const onSubmit = form.handleSubmit((v) => {
    const nullify = (s?: string) => (s ? s : null)
    update.mutate(
      { id: patient.id, ...v, middle_name: nullify(v.middle_name), suffix: nullify(v.suffix), civil_status: nullify(v.civil_status), contact_number: nullify(v.contact_number), email: nullify(v.email), purok_street: nullify(v.purok_street), philhealth_no: nullify(v.philhealth_no) },
      { onSuccess: () => { toast.success('Patient details updated.'); onOpenChange(false) }, onError: (err) => handleFormError(form, err) },
    )
  })

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>Edit {patient.patient_code}</SheetTitle>
          <SheetDescription>Demographic details only. Changes are recorded in the audit trail.</SheetDescription>
        </SheetHeader>
        <form id="patient-form" onSubmit={onSubmit} noValidate className="contents">
          <SheetBody className="grid gap-4 sm:grid-cols-2">
            <Field id="p-first" label="First name" required error={e.first_name?.message}><Input id="p-first" {...form.register('first_name')} /></Field>
            <Field id="p-middle" label="Middle name"><Input id="p-middle" {...form.register('middle_name')} /></Field>
            <Field id="p-last" label="Last name" required error={e.last_name?.message}><Input id="p-last" {...form.register('last_name')} /></Field>
            <Field id="p-suffix" label="Suffix"><Input id="p-suffix" {...form.register('suffix')} /></Field>
            <Field id="p-sex" label="Sex" required>
              <Select id="p-sex" {...form.register('sex')}><option value="male">Male</option><option value="female">Female</option></Select>
            </Field>
            <Field id="p-birth" label="Birthdate" required error={e.birthdate?.message}><Input id="p-birth" type="date" {...form.register('birthdate')} /></Field>
            <Field id="p-civil" label="Civil status">
              <Select id="p-civil" {...form.register('civil_status')}>
                <option value="">—</option>
                {['single', 'married', 'widowed', 'separated'].map((s) => <option key={s} value={s}>{s[0].toUpperCase() + s.slice(1)}</option>)}
              </Select>
            </Field>
            <Field id="p-contact" label="Mobile number" error={e.contact_number?.message}><Input id="p-contact" inputMode="numeric" {...form.register('contact_number')} /></Field>
            <Field id="p-email" label="Email" error={e.email?.message} className="sm:col-span-2"><Input id="p-email" type="email" {...form.register('email')} /></Field>
            <Field id="p-brgy" label="Barangay" required error={e.barangay?.message}>
              <Select id="p-brgy" {...form.register('barangay')}>{barangays.data?.map((b) => <option key={b} value={b}>{b}</option>)}</Select>
            </Field>
            <Field id="p-purok" label="Purok / street"><Input id="p-purok" {...form.register('purok_street')} /></Field>
            <Field id="p-philhealth" label="PhilHealth no." className="sm:col-span-2" hint="Stored encrypted"><Input id="p-philhealth" {...form.register('philhealth_no')} /></Field>
          </SheetBody>
        </form>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="patient-form" disabled={update.isPending}>{update.isPending && <Loader2 className="animate-spin" />} Save</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
