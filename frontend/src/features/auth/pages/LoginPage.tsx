import { zodResolver } from '@hookform/resolvers/zod'
import { AlertCircle, Eye, EyeOff, Loader2, ShieldCheck } from 'lucide-react'
import { useState } from 'react'
import { useForm } from 'react-hook-form'
import { useLocation, useNavigate, type Location } from 'react-router-dom'
import { toast } from 'sonner'
import { z } from 'zod'
import { BrandMark } from '@/components/layout/BrandMark'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Input } from '@/components/ui/input'
import { Label } from '@/components/ui/label'
import { getErrorMessage, isValidationError } from '@/lib/http'
import { useLogin } from '../hooks'

const loginSchema = z.object({
  login: z.string().trim().min(1, 'Enter your email or username'),
  password: z.string().min(1, 'Enter your password'),
  remember: z.boolean().optional(),
})

type LoginForm = z.infer<typeof loginSchema>

export function LoginPage() {
  const navigate = useNavigate()
  const location = useLocation()
  const login = useLogin()
  const [showPassword, setShowPassword] = useState(false)
  const [serverError, setServerError] = useState<string | null>(null)

  const form = useForm<LoginForm>({
    resolver: zodResolver(loginSchema),
    defaultValues: { login: '', password: '', remember: false },
  })

  const onSubmit = form.handleSubmit((values) => {
    setServerError(null)
    login.mutate(values, {
      onSuccess: (user) => {
        if (user.must_change_password) return navigate('/change-password', { replace: true })
        if (!user.roles.includes('super_admin')) return navigate('/forbidden', { replace: true })

        toast.success(`Welcome back, ${user.first_name}!`)
        const from = (location.state as { from?: Location } | null)?.from?.pathname
        navigate(from && from !== '/login' ? from : '/dashboard', { replace: true })
      },
      onError: (error) => {
        // 422 (wrong credentials, locked, inactive) and 429 (rate limit) carry a readable message
        setServerError(isValidationError(error) ? (error.response?.data.errors.login?.[0] ?? getErrorMessage(error)) : getErrorMessage(error))
        form.setValue('password', '')
      },
    })
  })

  const errors = form.formState.errors

  return (
    <div className="grid min-h-screen lg:grid-cols-2">
      {/* Branding panel */}
      <aside className="relative hidden overflow-hidden bg-primary p-12 text-primary-foreground lg:flex lg:flex-col lg:justify-between">
        <div className="absolute -right-24 -top-24 size-96 rounded-full bg-white/5" aria-hidden />
        <div className="absolute -bottom-32 -left-16 size-96 rounded-full bg-white/5" aria-hidden />
        <div className="relative flex items-center gap-3">
          <span className="grid size-10 place-items-center rounded-lg bg-white/15 text-xl font-bold">+</span>
          <span className="text-lg font-bold tracking-tight">HealthUP</span>
        </div>
        <div className="relative max-w-md">
          <h1 className="text-3xl font-semibold leading-tight">Integrated Community Operation Platform</h1>
          <p className="mt-3 text-primary-foreground/80">
            Municipal Health Office of Bongabong, Oriental Mindoro: one place for patient records, appointments, programs and
            document services.
          </p>
        </div>
        <p className="relative flex items-center gap-2 text-sm text-primary-foreground/75">
          <ShieldCheck className="size-4" aria-hidden />
          Access is logged and protected under the Data Privacy Act of 2012 (RA 10173).
        </p>
      </aside>

      {/* Form */}
      <main className="flex items-center justify-center bg-card px-6 py-12">
        <div className="w-full max-w-sm">
          <BrandMark className="mb-8 lg:hidden" />
          <h2 className="text-2xl font-semibold tracking-tight">Sign in</h2>
          <p className="mt-1 text-sm text-muted-foreground">Super Administrator portal</p>

          {serverError && (
            <Alert variant="destructive" className="mt-6">
              <AlertCircle />
              <AlertDescription>{serverError}</AlertDescription>
            </Alert>
          )}

          <form onSubmit={onSubmit} className="mt-6 space-y-5" noValidate>
            <div className="space-y-2">
              <Label htmlFor="login">Email or username</Label>
              <Input
                id="login"
                autoComplete="username"
                autoFocus
                aria-invalid={!!errors.login}
                {...form.register('login')}
              />
              {errors.login && <p className="text-sm text-destructive">{errors.login.message}</p>}
            </div>

            <div className="space-y-2">
              <Label htmlFor="password">Password</Label>
              <div className="relative">
                <Input
                  id="password"
                  type={showPassword ? 'text' : 'password'}
                  autoComplete="current-password"
                  className="pr-10"
                  aria-invalid={!!errors.password}
                  {...form.register('password')}
                />
                <button
                  type="button"
                  onClick={() => setShowPassword((v) => !v)}
                  className="absolute right-0 top-0 grid h-9 w-10 cursor-pointer place-items-center text-muted-foreground hover:text-foreground"
                  aria-label={showPassword ? 'Hide password' : 'Show password'}
                >
                  {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                </button>
              </div>
              {errors.password && <p className="text-sm text-destructive">{errors.password.message}</p>}
            </div>

            <label className="flex cursor-pointer items-center gap-2 text-sm">
              <input type="checkbox" className="size-4 accent-[hsl(var(--primary))]" {...form.register('remember')} />
              Keep me signed in on this device
            </label>

            <Button type="submit" className="w-full" size="lg" disabled={login.isPending}>
              {login.isPending && <Loader2 className="animate-spin" />}
              Sign in
            </Button>
          </form>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Forgot your password? Contact the MHO system administrator.
          </p>
        </div>
      </main>
    </div>
  )
}
