import { CalendarDays, ClipboardCheck, Clock, Pencil, Plus, Stethoscope, Ticket } from 'lucide-react'
import { useMemo, useState } from 'react'
import { toast } from 'sonner'
import { RequirePermission } from '@/components/auth/RequirePermission'
import { EmptyState } from '@/components/common/EmptyState'
import { FilterBar, SearchFilter, SelectFilter } from '@/components/common/FilterBar'
import { PageHeader } from '@/components/common/PageHeader'
import { Badge } from '@/components/ui/badge'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { Skeleton } from '@/components/ui/skeleton'
import { Switch } from '@/components/ui/switch'
import { useDepartments } from '@/features/roles/hooks'
import { usePermission } from '@/hooks/usePermission'
import { useListParams } from '@/hooks/useListParams'
import { formatPeso } from '@/lib/format'
import { getErrorMessage } from '@/lib/http'
import { cn } from '@/lib/utils'
import { RequirementsEditor } from '../components/RequirementsEditor'
import { ServiceFormSheet } from '../components/ServiceFormSheet'
import { useServiceMutations, useServices } from '../hooks'
import { CATEGORIES, WEEKDAYS, type HealthcareService } from '../types'

export function ServicesPage() {
  const { params, setParams, reset } = useListParams()
  const services = useServices({ ...params, per_page: 100, sort: 'name', direction: 'asc' })
  const departments = useDepartments()
  const { setAvailability } = useServiceMutations()
  const { can } = usePermission()
  const [formOpen, setFormOpen] = useState(false)
  const [editing, setEditing] = useState<HealthcareService | null>(null)
  const [requirementsFor, setRequirementsFor] = useState<number | null>(null)

  // Group by department for display
  const grouped = useMemo(() => {
    const map = new Map<string, HealthcareService[]>()
    for (const s of services.data?.data ?? []) {
      const key = s.department.name
      map.set(key, [...(map.get(key) ?? []), s])
    }
    return [...map.entries()].sort(([a], [b]) => a.localeCompare(b))
  }, [services.data])

  const toggle = (s: HealthcareService, value: boolean) =>
    setAvailability.mutate({ id: s.id, value }, {
      onSuccess: () => toast.success(`${s.name} is now ${value ? 'available' : 'unavailable'}.`),
      onError: (e) => toast.error(getErrorMessage(e)),
    })

  return (
    <>
      <PageHeader
        title="Healthcare Services"
        description="Services, schedules and requirements are configurable; nothing is hard-coded pending validation with MHO Bongabong."
        actions={<RequirePermission permission="services.manage"><Button onClick={() => { setEditing(null); setFormOpen(true) }}><Plus /> Add service</Button></RequirePermission>}
      />

      <FilterBar onReset={reset}>
        <SearchFilter value={params.search} onChange={(search) => setParams({ search })} placeholder="Search service name or code…" />
        <SelectFilter label="Department" value={params.department_id} onChange={(v) => setParams({ department_id: v })} options={(departments.data ?? []).map((d) => ({ value: d.id, label: d.name }))} />
        <SelectFilter label="Category" value={params.category} onChange={(v) => setParams({ category: v })} options={CATEGORIES} />
        <SelectFilter label="Availability" value={params.is_available} onChange={(v) => setParams({ is_available: v })} options={[{ value: '1', label: 'Available' }, { value: '0', label: 'Unavailable' }]} />
      </FilterBar>

      {services.isLoading ? (
        <div className="grid gap-4 md:grid-cols-2">{Array.from({ length: 4 }).map((_, i) => <Skeleton key={i} className="h-40" />)}</div>
      ) : grouped.length === 0 ? (
        <Card><EmptyState icon={Stethoscope} title="No services match the filters" /></Card>
      ) : (
        <div className="space-y-6">
          {grouped.map(([department, items]) => (
            <section key={department} aria-labelledby={`dept-${department}`}>
              <h2 id={`dept-${department}`} className="mb-2 text-sm font-semibold uppercase tracking-wide text-muted-foreground">{department}</h2>
              <div className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
                {items.map((s) => (
                  <Card key={s.id} className={cn('flex flex-col p-4', !s.is_available && 'bg-muted/40')}>
                    <div className="flex items-start justify-between gap-3">
                      <div className="min-w-0">
                        <p className="font-semibold leading-tight">{s.name}</p>
                        <p className="mt-0.5 font-mono text-xs text-muted-foreground">{s.code}</p>
                      </div>
                      <label className="flex shrink-0 items-center gap-2 text-xs text-muted-foreground">
                        {s.is_available ? 'Available' : 'Unavailable'}
                        <Switch checked={s.is_available} disabled={!can('services.manage') || setAvailability.isPending} onCheckedChange={(v) => toggle(s, v)} aria-label={`Availability of ${s.name}`} />
                      </label>
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      <Badge variant="secondary">{CATEGORIES.find((c) => c.value === s.category)?.label}</Badge>
                      {s.requires_appointment && <Badge variant="info">Appointment</Badge>}
                    </div>
                    <dl className="mt-3 grid grid-cols-2 gap-x-3 gap-y-1.5 text-sm">
                      <dt className="flex items-center gap-1.5 text-muted-foreground"><Ticket className="size-3.5" /> Fee</dt><dd>{formatPeso(s.fee)}</dd>
                      <dt className="flex items-center gap-1.5 text-muted-foreground"><CalendarDays className="size-3.5" /> Days</dt>
                      <dd>{s.operating_days.length === 7 ? 'Daily' : WEEKDAYS.filter((d) => s.operating_days.includes(d.value)).map((d) => d.label).join(', ') || '—'}</dd>
                      <dt className="flex items-center gap-1.5 text-muted-foreground"><Clock className="size-3.5" /> Slots/day</dt><dd>{s.slots_per_day ?? '—'}</dd>
                      {s.processing_days !== null && (<><dt className="flex items-center gap-1.5 text-muted-foreground"><Clock className="size-3.5" /> Processing</dt><dd>{s.processing_days} day(s)</dd></>)}
                    </dl>
                    <div className="mt-auto flex gap-2 pt-4">
                      <Button size="sm" variant="outline" onClick={() => setRequirementsFor(s.id)}>
                        <ClipboardCheck /> Requirements ({s.requirements_count ?? 0})
                      </Button>
                      <RequirePermission permission="services.manage">
                        <Button size="sm" variant="ghost" onClick={() => { setEditing(s); setFormOpen(true) }}><Pencil /> Edit</Button>
                      </RequirePermission>
                    </div>
                  </Card>
                ))}
              </div>
            </section>
          ))}
        </div>
      )}

      <ServiceFormSheet open={formOpen} onOpenChange={setFormOpen} service={editing} />
      <RequirementsEditor serviceId={requirementsFor} onClose={() => setRequirementsFor(null)} />
    </>
  )
}
