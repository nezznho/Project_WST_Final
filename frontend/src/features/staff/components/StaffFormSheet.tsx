import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useEffect } from 'react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Field } from '@/components/common/Field'
import { Button } from '@/components/ui/button'
import { Checkbox, Select } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Sheet, SheetBody, SheetContent, SheetDescription, SheetFooter, SheetHeader, SheetTitle } from '@/components/ui/sheet'
import { useDepartments, useRoles } from '@/features/roles/hooks'
import { handleFormError } from '@/lib/api'
import { useStaffMutations } from '../hooks'
import type { Staff } from '../types'

const optional = z.string().trim().optional().or(z.literal(''))

const schema = z
  .object({
    first_name: z.string().trim().min(1, 'Required'),
    middle_name: optional,
    last_name: z.string().trim().min(1, 'Required'),
    suffix: optional,
    email: z.string().trim().email('Enter a valid email'),
    username: z.string().trim().min(4, 'At least 4 characters').regex(/^[\w.-]+$/, 'Letters, numbers, dots, - and _ only'),
    contact_number: z.string().trim().regex(/^(09\d{9})?$/, 'Use 11 digits starting with 09').optional(),
    department_id: z.coerce.number({ invalid_type_error: 'Choose a department' }).min(1, 'Choose a department'),
    position: z.string().trim().min(1, 'Required'),
    employee_id: optional,
    role: z.string().min(1, 'Choose a role'),
    password_mode: z.enum(['manual', 'invite']),
    password: z.string().optional(),
    password_confirmation: z.string().optional(),
    must_change_password: z.boolean(),
  })
  .superRefine((v, ctx) => {
    if (v.password_mode === 'manual' && v.password !== undefined) {
      if (v.password.length < 8) ctx.addIssue({ code: 'custom', path: ['password'], message: 'At least 8 characters' })
      if (v.password !== v.password_confirmation) ctx.addIssue({ code: 'custom', path: ['password_confirmation'], message: 'Passwords do not match' })
    }
  })

type FormValues = z.infer<typeof schema>

const blank: FormValues = {
  first_name: '', middle_name: '', last_name: '', suffix: '', email: '', username: '', contact_number: '',
  department_id: 0, position: '', employee_id: '', role: 'staff', password_mode: 'invite', password: '', password_confirmation: '',
  must_change_password: true,
}

interface Props {
  open: boolean
  onOpenChange: (open: boolean) => void
  staff: Staff | null // null = create
  onCreated?: (staff: Staff, temporaryPassword: string | null) => void
}

export function StaffFormSheet({ open, onOpenChange, staff, onCreated }: Props) {
  const departments = useDepartments(true)
  const roles = useRoles()
  const { create, update } = useStaffMutations()
  const editing = !!staff

  const form = useForm<FormValues>({ resolver: zodResolver(schema), defaultValues: blank })
  const mode = form.watch('password_mode')
  const errors = form.formState.errors

  useEffect(() => {
    if (!open) return
    form.reset(
      staff
        ? {
            ...blank,
            first_name: staff.first_name, middle_name: staff.middle_name ?? '', last_name: staff.last_name, suffix: staff.suffix ?? '',
            email: staff.email, username: staff.username, contact_number: staff.contact_number ?? '',
            department_id: staff.department?.id ?? 0, position: staff.position ?? '', employee_id: staff.employee_id ?? '',
            role: staff.role ?? 'staff', password: undefined, password_confirmation: undefined,
          }
        : blank,
    )
  }, [open, staff, form])

  const onSubmit = form.handleSubmit((values) => {
    const body = {
      ...values,
      middle_name: values.middle_name || null, suffix: values.suffix || null,
      contact_number: values.contact_number || null, employee_id: values.employee_id || null,
    }
    if (editing) {
      const { password_mode: _m, password: _p, password_confirmation: _c, must_change_password: _f, ...rest } = body
      void _m; void _p; void _c; void _f
      update.mutate({ id: staff!.id, ...rest }, {
        onSuccess: () => {
          toast.success('Staff account updated.')
          onOpenChange(false)
        },
        onError: (e) => handleFormError(form, e),
      })
    } else {
      create.mutate(body, {
        onSuccess: (res) => {
          toast.success(`Account created for ${res.data.full_name}.`)
          onOpenChange(false)
          onCreated?.(res.data, res.meta.temporary_password)
        },
        onError: (e) => handleFormError(form, e),
      })
    }
  })

  const pending = create.isPending || update.isPending

  return (
    <Sheet open={open} onOpenChange={(v) => !pending && onOpenChange(v)}>
      <SheetContent>
        <SheetHeader>
          <SheetTitle>{editing ? `Edit ${staff!.full_name}` : 'Add staff account'}</SheetTitle>
          <SheetDescription>Staff belong to one department; their role decides what they can do.</SheetDescription>
        </SheetHeader>
        <form id="staff-form" onSubmit={onSubmit} noValidate className="contents">
          <SheetBody className="space-y-6">
            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold">Personal information</legend>
              <Field id="first_name" label="First name" required error={errors.first_name?.message}>
                <Input id="first_name" aria-invalid={!!errors.first_name} {...form.register('first_name')} />
              </Field>
              <Field id="middle_name" label="Middle name" error={errors.middle_name?.message}>
                <Input id="middle_name" {...form.register('middle_name')} />
              </Field>
              <Field id="last_name" label="Last name" required error={errors.last_name?.message}>
                <Input id="last_name" aria-invalid={!!errors.last_name} {...form.register('last_name')} />
              </Field>
              <Field id="suffix" label="Suffix" error={errors.suffix?.message}>
                <Input id="suffix" placeholder="Jr., III" {...form.register('suffix')} />
              </Field>
              <Field id="contact_number" label="Mobile number" error={errors.contact_number?.message}>
                <Input id="contact_number" inputMode="numeric" placeholder="09XXXXXXXXX" {...form.register('contact_number')} />
              </Field>
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold">Employment</legend>
              <Field id="department_id" label="Department" required error={errors.department_id?.message}>
                <Select id="department_id" aria-invalid={!!errors.department_id} {...form.register('department_id')}>
                  <option value={0}>Select department…</option>
                  {departments.data?.map((d) => <option key={d.id} value={d.id}>{d.name}</option>)}
                </Select>
              </Field>
              <Field id="position" label="Position" required error={errors.position?.message}>
                <Input id="position" placeholder="e.g. Nurse II" {...form.register('position')} />
              </Field>
              <Field id="employee_id" label="Employee ID" error={errors.employee_id?.message}>
                <Input id="employee_id" {...form.register('employee_id')} />
              </Field>
              <Field id="role" label="Role" required error={errors.role?.message} hint={staff?.is_self ? 'You cannot remove your own Super Admin role.' : undefined}>
                <Select id="role" disabled={staff?.is_self} {...form.register('role')}>
                  {roles.data?.filter((r) => r.name !== 'citizen').map((r) => <option key={r.id} value={r.name}>{r.label}</option>)}
                </Select>
              </Field>
            </fieldset>

            <fieldset className="grid gap-4 sm:grid-cols-2">
              <legend className="mb-2 text-sm font-semibold">Sign-in</legend>
              <Field id="email" label="Email" required error={errors.email?.message}>
                <Input id="email" type="email" aria-invalid={!!errors.email} {...form.register('email')} />
              </Field>
              <Field id="username" label="Username" required error={errors.username?.message}>
                <Input id="username" autoComplete="off" aria-invalid={!!errors.username} {...form.register('username')} />
              </Field>

              {!editing && (
                <>
                  <div className="space-y-2 sm:col-span-2">
                    <p className="text-sm font-medium">Initial password</p>
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                      <input type="radio" value="invite" className="mt-0.5 accent-[hsl(var(--primary))]" {...form.register('password_mode')} />
                      <span>Email an invite with a temporary password <span className="block text-xs text-muted-foreground">The staff member must change it on first sign-in.</span></span>
                    </label>
                    <label className="flex cursor-pointer items-start gap-2 text-sm">
                      <input type="radio" value="manual" className="mt-0.5 accent-[hsl(var(--primary))]" {...form.register('password_mode')} />
                      <span>Set an initial password now</span>
                    </label>
                  </div>
                  {mode === 'manual' && (
                    <>
                      <Field id="password" label="Password" required error={errors.password?.message} hint="8+ characters, upper- and lowercase letters and a number">
                        <Input id="password" type="password" autoComplete="new-password" {...form.register('password')} />
                      </Field>
                      <Field id="password_confirmation" label="Confirm password" required error={errors.password_confirmation?.message}>
                        <Input id="password_confirmation" type="password" autoComplete="new-password" {...form.register('password_confirmation')} />
                      </Field>
                      <label className="flex items-center gap-2 text-sm sm:col-span-2">
                        <Checkbox {...form.register('must_change_password')} /> Require a password change on first sign-in
                      </label>
                    </>
                  )}
                </>
              )}
            </fieldset>
          </SheetBody>
        </form>
        <SheetFooter>
          <Button variant="outline" onClick={() => onOpenChange(false)} disabled={pending}>Cancel</Button>
          <Button type="submit" form="staff-form" disabled={pending}>
            {pending && <Loader2 className="animate-spin" />}
            {editing ? 'Save changes' : 'Create account'}
          </Button>
        </SheetFooter>
      </SheetContent>
    </Sheet>
  )
}
