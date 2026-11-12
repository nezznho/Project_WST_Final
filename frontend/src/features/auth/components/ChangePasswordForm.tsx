import { zodResolver } from '@hookform/resolvers/zod'
import { Loader2 } from 'lucide-react'
import { useForm } from 'react-hook-form'
import { toast } from 'sonner'
import { z } from 'zod'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage, isValidationError } from '@/lib/http'
import { useChangePassword } from '../hooks'

/**
 * Client-side checks mirror the default password policy for quick feedback.
 * The server applies the real policy from System Settings and its
 * messages are shown under the matching field.
 */
const schema = z
  .object({
    current_password: z.string().min(1, 'Enter your current password'),
    password: z
      .string()
      .min(8, 'Use at least 8 characters')
      .regex(/[a-z]/, 'Include a lowercase letter')
      .regex(/[A-Z]/, 'Include an uppercase letter')
      .regex(/\d/, 'Include a number'),
    password_confirmation: z.string(),
  })
  .refine((v) => v.password === v.password_confirmation, {
    path: ['password_confirmation'],
    message: 'Passwords do not match',
  })

type FormValues = z.infer<typeof schema>
const FIELDS: (keyof FormValues)[] = ['current_password', 'password', 'password_confirmation']

export function ChangePasswordForm({ onSuccess }: { onSuccess?: () => void }) {
  const changePassword = useChangePassword()
  const form = useForm<FormValues>({
    resolver: zodResolver(schema),
    defaultValues: { current_password: '', password: '', password_confirmation: '' },
  })
  const errors = form.formState.errors

  const onSubmit = form.handleSubmit((values) =>
    changePassword.mutate(values, {
      onSuccess: (res) => {
        toast.success(res.message)
        form.reset()
        onSuccess?.()
      },
      onError: (error) => {
        if (isValidationError(error)) {
          for (const [field, messages] of Object.entries(error.response!.data.errors)) {
            if (FIELDS.includes(field as keyof FormValues)) {
              form.setError(field as keyof FormValues, { message: messages[0] })
            }
          }
        } else {
          toast.error(getErrorMessage(error))
        }
      },
    }),
  )

  return (
    <form onSubmit={onSubmit} className="space-y-4" noValidate>
      <Field id="current_password" label="Current password" error={errors.current_password?.message}>
        <Input id="current_password" type="password" autoComplete="current-password" aria-invalid={!!errors.current_password} {...form.register('current_password')} />
      </Field>
      <Field id="password" label="New password" error={errors.password?.message} hint="At least 8 characters with upper- and lowercase letters and a number.">
        <Input id="password" type="password" autoComplete="new-password" aria-invalid={!!errors.password} {...form.register('password')} />
      </Field>
      <Field id="password_confirmation" label="Confirm new password" error={errors.password_confirmation?.message}>
        <Input id="password_confirmation" type="password" autoComplete="new-password" aria-invalid={!!errors.password_confirmation} {...form.register('password_confirmation')} />
      </Field>
      <Button type="submit" disabled={changePassword.isPending}>
        {changePassword.isPending && <Loader2 className="animate-spin" />}
        Update password
      </Button>
    </form>
  )
}

function Field({ id, label, error, hint, children }: { id: string; label: string; error?: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="space-y-2">
      <Label htmlFor={id}>{label}</Label>
      {children}
      {error ? <p className="text-sm text-destructive">{error}</p> : hint && <p className="text-xs text-muted-foreground">{hint}</p>}
    </div>
  )
}
