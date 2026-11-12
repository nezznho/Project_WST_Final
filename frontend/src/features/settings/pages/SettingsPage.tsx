import { AlertTriangle, ImageUp, Loader2, Save } from 'lucide-react'
import { useEffect, useRef, useState } from 'react'
import { toast } from 'sonner'
import { Field } from '@/components/common/Field'
import { PageHeader } from '@/components/common/PageHeader'
import { Alert, AlertDescription } from '@/components/ui/alert'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { Textarea } from '@/components/ui/form-controls'
import { Input } from '@/components/ui/input'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { isValidationError, getErrorMessage } from '@/lib/http'
import { cn } from '@/lib/utils'
import { useSettings, useSettingsMutations } from '../hooks'
import type { SettingItem, SettingsGroups } from '../types'

type Group = keyof SettingsGroups
type Values = Record<string, unknown>
const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun']

const toValues = (items: SettingItem[] = []): Values => Object.fromEntries(items.map((i) => [i.key, i.value]))

export function SettingsPage() {
  const settings = useSettings()
  const { update, uploadLogo } = useSettingsMutations()
  const [tab, setTab] = useState<Group>('general')
  const [values, setValues] = useState<Record<Group, Values>>({ general: {}, security: {}, appointments: {}, maintenance: {} })
  const [errors, setErrors] = useState<Record<string, string[]>>({})
  const fileRef = useRef<HTMLInputElement>(null)

  useEffect(() => {
    const d = settings.data?.data
    if (d) setValues({ general: toValues(d.general), security: toValues(d.security), appointments: toValues(d.appointments), maintenance: toValues(d.maintenance) })
  }, [settings.data])

  const set = (group: Group, key: string, value: unknown) => setValues((v) => ({ ...v, [group]: { ...v[group], [key]: value } }))
  const v = values[tab]
  const err = (key: string) => errors[key]?.[0]

  const save = () => {
    const { logo_path: _l, ...payload } = values[tab]
    void _l
    setErrors({})
    update.mutate({ group: tab, values: payload }, {
      onSuccess: () => toast.success('Settings saved. The settings cache was refreshed.'),
      onError: (e) => (isValidationError(e) ? (setErrors(e.response!.data.errors), toast.error('Please check the highlighted fields.')) : toast.error(getErrorMessage(e))),
    })
  }

  const onLogo = (file?: File) =>
    file && uploadLogo.mutate(file, { onSuccess: () => toast.success('Logo uploaded.'), onError: (e) => toast.error(getErrorMessage(e)) })

  if (settings.isLoading) return <Skeleton className="h-[32rem]" />

  const num = (group: Group, key: string, label: string, hint: string, min: number, max: number, suffix?: string) => (
    <Field id={key} label={label} hint={hint} error={err(key)}>
      <div className="flex items-center gap-2">
        <Input id={key} type="number" min={min} max={max} className="w-28" value={String(values[group][key] ?? '')} onChange={(e) => set(group, key, e.target.value === '' ? '' : Number(e.target.value))} />
        {suffix && <span className="text-sm text-muted-foreground">{suffix}</span>}
      </div>
    </Field>
  )
  const toggle = (group: Group, key: string, label: string, hint?: string) => (
    <label className="flex items-start justify-between gap-4 rounded-lg border p-3">
      <span><span className="block text-sm font-medium">{label}</span>{hint && <span className="block text-xs text-muted-foreground">{hint}</span>}</span>
      <Switch checked={Boolean(values[group][key])} onCheckedChange={(c) => set(group, key, c)} />
    </label>
  )

  const hours = (v.office_hours ?? { days: [], open: '08:00', close: '17:00' }) as { days: string[]; open: string; close: string }

  return (
    <>
      <PageHeader title="System Settings" description="Configuration shared by every HealthUP portal. Each save is audit-logged and refreshes the settings cache."
        actions={<Button onClick={save} disabled={update.isPending}>{update.isPending ? <Loader2 className="animate-spin" /> : <Save />} Save {tab} settings</Button>} />

      <Tabs value={tab} onValueChange={(t) => { setTab(t as Group); setErrors({}) }}>
        <TabsList>
          <TabsTrigger value="general">General</TabsTrigger>
          <TabsTrigger value="security">Security</TabsTrigger>
          <TabsTrigger value="appointments">Appointments</TabsTrigger>
          <TabsTrigger value="maintenance">Maintenance</TabsTrigger>
        </TabsList>

        <TabsContent value="general" className="grid gap-4 lg:grid-cols-3">
          <Card className="lg:col-span-2">
            <CardHeader><CardTitle>Office information</CardTitle><CardDescription>Shown in the sidebar, emails and PDF report headers.</CardDescription></CardHeader>
            <CardContent className="grid gap-4 sm:grid-cols-2">
              <Field id="mho_name" label="Office name" required error={err('mho_name')} className="sm:col-span-2"><Input id="mho_name" value={String(v.mho_name ?? '')} onChange={(e) => set('general', 'mho_name', e.target.value)} /></Field>
              <Field id="mho_address" label="Address" required error={err('mho_address')} className="sm:col-span-2"><Input id="mho_address" value={String(v.mho_address ?? '')} onChange={(e) => set('general', 'mho_address', e.target.value)} /></Field>
              <Field id="mho_contact" label="Contact number" error={err('mho_contact')}><Input id="mho_contact" value={String(v.mho_contact ?? '')} onChange={(e) => set('general', 'mho_contact', e.target.value)} /></Field>
              <Field id="mho_email" label="Email" error={err('mho_email')}><Input id="mho_email" type="email" value={String(v.mho_email ?? '')} onChange={(e) => set('general', 'mho_email', e.target.value)} /></Field>
              <fieldset className="space-y-2 sm:col-span-2">
                <legend className="text-sm font-medium">Office hours</legend>
                <div className="flex flex-wrap gap-1.5">
                  {DAYS.map((d) => {
                    const on = hours.days.includes(d)
                    return <button key={d} type="button" aria-pressed={on} onClick={() => set('general', 'office_hours', { ...hours, days: on ? hours.days.filter((x) => x !== d) : [...hours.days, d] })}
                      className={cn('h-8 w-12 cursor-pointer rounded-md border text-sm capitalize', on ? 'border-primary bg-primary text-primary-foreground' : 'bg-card hover:bg-accent')}>{d}</button>
                  })}
                </div>
                <div className="flex items-center gap-2">
                  <Input type="time" className="w-32" value={hours.open} onChange={(e) => set('general', 'office_hours', { ...hours, open: e.target.value })} aria-label="Opening time" />
                  <span className="text-sm text-muted-foreground">to</span>
                  <Input type="time" className="w-32" value={hours.close} onChange={(e) => set('general', 'office_hours', { ...hours, close: e.target.value })} aria-label="Closing time" />
                </div>
                {(err('office_hours.close') || err('office_hours.days')) && <p className="text-sm text-destructive">{err('office_hours.close') ?? err('office_hours.days')}</p>}
              </fieldset>
            </CardContent>
          </Card>
          <Card>
            <CardHeader><CardTitle>Logo</CardTitle><CardDescription>PNG, JPG or WEBP up to 1 MB. Used on PDF reports.</CardDescription></CardHeader>
            <CardContent className="flex flex-col items-center gap-4">
              <div className="grid size-32 place-items-center overflow-hidden rounded-xl border bg-muted">
                {settings.data?.meta.logo_url ? <img src={settings.data.meta.logo_url} alt="MHO logo" className="size-full object-contain" /> : <span className="text-xs text-muted-foreground">No logo</span>}
              </div>
              <input ref={fileRef} type="file" accept="image/png,image/jpeg,image/webp" className="hidden" onChange={(e) => { onLogo(e.target.files?.[0]); e.target.value = '' }} />
              <Button variant="outline" onClick={() => fileRef.current?.click()} disabled={uploadLogo.isPending}>
                {uploadLogo.isPending ? <Loader2 className="animate-spin" /> : <ImageUp />} Upload logo
              </Button>
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="security">
          <Card>
            <CardHeader><CardTitle>Sign-in and passwords</CardTitle><CardDescription>Applies to every account. Password rules are checked whenever a password is set.</CardDescription></CardHeader>
            <CardContent className="grid gap-5 md:grid-cols-2">
              {num('security', 'session_timeout_minutes', 'Session timeout', 'Idle time before users are signed out', 5, 1440, 'minutes')}
              {num('security', 'max_login_attempts', 'Max failed sign-in attempts', 'Before the account is locked', 3, 20, 'attempts')}
              {num('security', 'lockout_minutes', 'Lockout duration', 'How long a locked account stays locked', 1, 1440, 'minutes')}
              {num('security', 'password_min_length', 'Minimum password length', 'At least 8', 8, 64, 'characters')}
              {toggle('security', 'password_require_mixed_case', 'Require upper- and lowercase letters')}
              {toggle('security', 'password_require_numbers', 'Require a number')}
              {toggle('security', 'password_require_symbols', 'Require a symbol')}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="appointments">
          <Card>
            <CardHeader><CardTitle>Appointment rules</CardTitle><CardDescription>Used by the citizen portal when booking and cancelling.</CardDescription></CardHeader>
            <CardContent className="grid gap-5 md:grid-cols-2">
              {num('appointments', 'lead_time_days', 'Booking lead time', 'Minimum days in advance for online bookings', 0, 60, 'days')}
              {num('appointments', 'cancellation_window_hours', 'Cancellation window', 'Citizens may cancel up to this many hours before', 0, 168, 'hours')}
            </CardContent>
          </Card>
        </TabsContent>

        <TabsContent value="maintenance">
          <Card>
            <CardHeader><CardTitle>Maintenance mode</CardTitle><CardDescription>While on, only Super Admins can sign in. Others see the message below.</CardDescription></CardHeader>
            <CardContent className="space-y-4">
              {Boolean(values.maintenance.maintenance_mode) && (
                <Alert variant="warning"><AlertTriangle /><AlertDescription>Maintenance mode is ON after you save. Staff and citizens will not be able to sign in.</AlertDescription></Alert>
              )}
              {toggle('maintenance', 'maintenance_mode', 'Maintenance mode', 'Block sign-in for everyone except Super Admins')}
              <Field id="maintenance_message" label="Message shown to users" error={err('maintenance_message')}>
                <Textarea id="maintenance_message" value={String(values.maintenance.maintenance_message ?? '')} onChange={(e) => set('maintenance', 'maintenance_message', e.target.value)} maxLength={500} />
              </Field>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>
    </>
  )
}
