import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { Controller, useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field } from '@/components/common/Field'
import { Button } from '@/components/ui/button'
import { Checkbox, Select, Textarea } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useDepartments } from '@/features/roles/hooks'
import { handleFormError } from '@/lib/api'
import { cn } from '@/lib/utils'
import { useServiceMutations } from '../hooks'
import { CATEGORIES, WEEKDAYS, type HealthcareService, type Weekday } from '../types'

const num = z.union([z.literal(''), z.coerce.number().min(0)]).optional()

const schema = z.object({
  department_id: z.coerce.number().min(1, 'Choose a department'),
  code: z.string().trim().min(2, 'Required').regex(/^[\w-]+$/, 'Letters, numbers, - and _ only'),
  name: z.string().trim().min(2, 'Required'),
  description: z.string().optional(),
  category: z.enum(['consultation', 'laboratory', 'program', 'document']),
  requires_appointment: z.boolean(),
  is_available: z.boolean(),
  fee: num,
  processing_days: num,
  slots_per_day: num,
  operating_days: z.array(z.enum(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])),
})
type FormValues = z.infer<typeof schema>

const blank: FormValues = {
  department_id: 0, code: '', name: '', description: '', category: 'consultation', requires_appointment: true, is_available: true,
  fee: '', processing_days: '', slots_per_day: '', operating_days: ['mon', 'tue', 'wed', 'thu', 'fri'],
}

export function ServiceFormSheet({ open, onOpenChange, service }: { open: boolean; onOpenChange: (v: boolean) => void; service: HealthcareService | null }) {
  const departments = useDepartments(true)
  const { create, update } = useServiceMutations()
  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: blank })
  const e = form.formState.errors
  const category = form.watch('category')

  useEffect(() => {
    if (!open) return
    form.reset(service ? {
      department_id: service.department.id, code: service.code, name: service.name, description: service.description ?? '',
      category: service.category, requires_appointment: service.requires_appointment, is_available: service.is_available,
      fee: service.fee ?? '', processing_days: service.processing_days ?? '', slots_per_day: service.slots_per_day ?? '',
      operating_days: service.operating_days,
    } : blank)
  }, [open, service, form])

  const onSubmit = form.handleSubmit((v) => {
    const n = (x: number | '' | undefined) => (x === '' || x === undefined ? null : Number(x))
    const body = { ...v, description: v.description || null, fee: n(v.fee), processing_days: n(v.processing_days), slots_per_day: n(v.slots_per_day) }
    const opts = { onSuccess: () => { toast.success(service ? 'Service updated.' : 'Service added.'); onOpenChange(false) }, onError: (err: unknown) => handleFormError(form, err) }
    if (service) update.mutate({ id: service.id, ...body }, opts)
    else create.mutate(body, opts)
  })

  const pending = create.isPending || update.isPending

  return (
    <Sheet open={open} onOpenChange={onOpenChange}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{service ? `Edit ${service.name}` : 'Add healthcare service'}</SheetTitle>
          <SheetDescription>Fees, schedules and processing days are placeholders until validated with MHO Bongabong.</SheetDescription>
        </SheetHeader>
        <form id="service-form" onSubmit={onSubmit} noValidate className="contents">
          <SheetBody className="grid gap-4 sm:grid-cols-2">
            <Field id="s-dept" label="Department" required error={e.department_id?.message}>
              <Select id="s-dept" {...form.register('department_id')}>
                <option value={0}>Select…</option>
                {departments.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
              </Select>
            </Field>
            <Field id="s-category" label="Category" required>
              <Select id="s-category" {...form.register('category')}>{CATEGORIES.map((c) => <option key={c.value} value={c.value}>{c.label}</option>)}</Select>
            </Field>
            <Field id="s-code" label="Code" required error={e.code?.message}><Input id="s-code" placeholder="OPD-CONS" {...form.register('code')} /></Field>
            <Field id="s-name" label="Name" required error={e.name?.message}><Input id="s-name" {...form.register('name')} /></Field>
            <Field id="s-desc" label="Description" className="sm:col-span-2"><Textarea id="s-desc" {...form.register('description')} /></Field>
            <Field id="s-fee" label="Fee (₱)" hint="Leave blank if free" error={e.fee?.message}><Input id="s-fee" type="number" min={0} step="0.01" {...form.register('fee')} /></Field>
            <Field id="s-days" label="Processing days" hint={category === 'document' ? 'Used to flag overdue applications' : 'Optional'} error={e.processing_days?.message}>
              <Input id="s-days" type="number" min={0} {...form.register('processing_days')} />
            </Field>

            <fieldset className="space-y-2 sm:col-span-2">
              <legend className="text-sm font-medium">Schedule</legend>
              <Controller
                control={form.control}
                name="operating_days"
                render={({ field }) => (
                  <div className="flex flex-wrap gap-1.5" role="group" aria-label="Operating days">
                    {WEEKDAYS.map((d) => {
                      const on = field.value.includes(d.value)
                      return (
                        <button key={d.value} type="button" aria-pressed={on}
                          onClick={() => field.onChange(on ? field.value.filter((x: Weekday) => x !== d.value) : [...field.value, d.value])}
                          className={cn('h-8 w-12 cursor-pointer rounded-md border text-sm font-medium', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')}>
                          {d.label}
                        </button>
                      )
                    })}
                  </div>
                )}
              />
            </fieldset>
            <Field id="s-slots" label="Slots per day" hint="Daily appointment capacity" error={e.slots_per_day?.message}><Input id="s-slots" type="number" min={1} {...form.register('slots_per_day')} /></Field>
            <div className="space-y-2 pt-6">
              <label className="flex items-center gap-2 text-sm"><Checkbox {...form.register('requires_appointment')} /> Requires appointment</label>
              <label className="flex items-center gap-2 text-sm"><Checkbox {...form.register('is_available')} /> Available to the public</label>
            </div>
          </SheetBody>
        </form>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)}>Cancel</Button>
          <Button type="submit" form="service-form" disabled={pending}>{pending && <Loader2 className="animate-spin" />} Save</Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
