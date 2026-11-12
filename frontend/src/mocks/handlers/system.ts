import { HttpResponse } from 'msw'
import {
  DOC_TYPES, PLACEHOLDERS, PROGRAMS, SAMPLE, announcements, appointments, auditLogs, backups, departments, documentOverdue, documents, feedback, labs,
  loginActivities, maskName, notificationLogs, patients, programRecords, services, settings, staff, staffName, templates, ymd, type MockAudit,
} from '../data/db'
import { eq, paginate } from '../list'
import { validationError } from '../utils'
import { admin, currentPassword, currentUserId, json, noContent, notFound, ok } from './helpers'

const userRef = (id: number | null) => { const s = staff.find((x) => x.id === id); return s ? { id: s.id, name: staffName(s)! } : null }

export function presentAudit(l: MockAudit, detail: boolean) {
  return {
    id: l.id, action: l.action, module: l.module, description: l.description, subject_type: l.subject_type, subject_id: l.subject_id, user: userRef(l.user_id), ip_address: l.ip_address,
    ...(detail ? { user_agent: l.user_agent, old_values: l.old_values, new_values: l.new_values } : {}),
    has_changes: !!(l.old_values || l.new_values), created_at: l.created_at,
  }
}

function audit(action: string, module: string, description: string, nw: Record<string, unknown> | null = null) {
  auditLogs.push({ id: auditLogs.length + 1, action, module, description, subject_type: null, subject_id: null, user_id: currentUserId(), ip_address: '127.0.0.1', user_agent: navigator.userAgent, old_values: null, new_values: nw, created_at: new Date().toISOString() })
}

const passwordError = () => validationError({ password: ['The password is incorrect.'] })

// ------------------------------------------------------------------ reports (same shape as ReportService)

const REPORTS: Record<string, string> = {
  'service-utilization': 'Service Utilization', appointments: 'Appointments', 'patient-registrations': 'Patient Registrations',
  'document-applications': 'Document Applications', 'program-summary': 'Program Summary', 'laboratory-turnaround': 'Laboratory Turnaround', 'feedback-summary': 'Feedback Summary',
}
const cols = (m: Record<string, string>) => Object.entries(m).map(([key, label]) => ({ key, label }))
const inRange = (d: string | null, from: string, to: string) => !!d && d.slice(0, 10) >= from && d.slice(0, 10) <= to

function buildReport(type: string, url: URL) {
  const to = url.searchParams.get('to') ?? ymd(new Date())
  const from = url.searchParams.get('from') ?? ymd(new Date(new Date(to).getTime() - 29 * 86400000))
  const dept = Number(url.searchParams.get('department')) || null
  const svcDept = (sid: number | null) => services.find((s) => s.id === sid)?.department_id
  const base = { type, title: `${REPORTS[type]} Report`, period: { from, to }, department_id: dept, generated_at: new Date().toISOString() }

  switch (type) {
    case 'service-utilization': {
      const items = appointments.filter((a) => inRange(a.scheduled_date, from, to) && (!dept || svcDept(a.service_id) === dept))
      const rows = services.map((s) => {
        const g = items.filter((a) => a.service_id === s.id)
        const done = g.filter((a) => a.status === 'completed').length
        const closed = g.filter((a) => ['completed', 'no_show'].includes(a.status)).length
        return { service: s.name, department: departments.find((d) => d.id === s.department_id)?.name ?? null, total: g.length, completed: done, cancelled: g.filter((a) => a.status === 'cancelled').length, no_show: g.filter((a) => a.status === 'no_show').length, completion_rate: closed ? Math.round((done / closed) * 1000) / 10 : null }
      }).filter((r) => r.total).sort((a, b) => b.total - a.total)
      return { ...base, description: 'Appointments per healthcare service and how many were completed.',
        summary: [{ label: 'Total appointments', value: items.length }, { label: 'Completed', value: rows.reduce((s, r) => s + r.completed, 0) }, { label: 'Cancelled', value: rows.reduce((s, r) => s + r.cancelled, 0) }, { label: 'No-show', value: rows.reduce((s, r) => s + r.no_show, 0) }],
        chart: { type: 'bar', x: 'service', series: [{ key: 'completed', label: 'Completed' }, { key: 'cancelled', label: 'Cancelled' }], data: rows.slice(0, 10) },
        columns: cols({ service: 'Service', department: 'Department', total: 'Total', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No-show', completion_rate: 'Completion rate (%)' }), rows }
    }
    case 'appointments': {
      const items = appointments.filter((a) => inRange(a.scheduled_date, from, to) && (!dept || svcDept(a.service_id) === dept))
      const rows = []
      for (let d = new Date(from + 'T00:00:00'); ymd(d) <= to; d.setDate(d.getDate() + 1)) {
        const g = items.filter((a) => a.scheduled_date === ymd(d))
        rows.push({ date: ymd(d), total: g.length, completed: g.filter((a) => a.status === 'completed').length, cancelled: g.filter((a) => a.status === 'cancelled').length, no_show: g.filter((a) => a.status === 'no_show').length, online: g.filter((a) => a.source === 'online').length, walk_in: g.filter((a) => a.source === 'walk_in').length })
      }
      return { ...base, description: 'Daily appointments by outcome and booking source.',
        summary: [{ label: 'Total appointments', value: items.length }, { label: 'Completed', value: items.filter((a) => a.status === 'completed').length }, { label: 'Online bookings', value: items.filter((a) => a.source === 'online').length }, { label: 'Walk-ins', value: items.filter((a) => a.source === 'walk_in').length }],
        chart: { type: 'line', x: 'date', series: [{ key: 'total', label: 'Total' }, { key: 'completed', label: 'Completed' }], data: rows },
        columns: cols({ date: 'Date', total: 'Total', completed: 'Completed', cancelled: 'Cancelled', no_show: 'No-show', online: 'Online', walk_in: 'Walk-in' }), rows }
    }
    case 'patient-registrations': {
      const items = patients.filter((p) => inRange(p.created_at, from, to))
      const byBrgy = [...new Set(items.map((p) => p.barangay))].map((b) => { const g = items.filter((p) => p.barangay === b); return { barangay: b, total: g.length, verified: g.filter((p) => p.registration_status === 'verified').length, pending: g.filter((p) => p.registration_status === 'pending').length, rejected: g.filter((p) => p.registration_status === 'rejected').length, male: g.filter((p) => p.sex === 'male').length, female: g.filter((p) => p.sex === 'female').length } }).sort((a, b) => b.total - a.total)
      const months = [...new Set(items.map((p) => p.created_at.slice(0, 7)))].sort().map((m) => ({ month: new Date(m + '-01T00:00:00').toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), total: items.filter((p) => p.created_at.startsWith(m)).length }))
      return { ...base, description: 'New patient registrations by barangay.',
        summary: [{ label: 'New registrations', value: items.length }, { label: 'Verified', value: items.filter((p) => p.registration_status === 'verified').length }, { label: 'Pending', value: items.filter((p) => p.registration_status === 'pending').length }, { label: 'Barangays reached', value: byBrgy.length }],
        chart: { type: 'bar', x: 'month', series: [{ key: 'total', label: 'Registrations' }], data: months },
        columns: cols({ barangay: 'Barangay', total: 'Total', verified: 'Verified', pending: 'Pending', rejected: 'Rejected', male: 'Male', female: 'Female' }), rows: byBrgy }
    }
    case 'document-applications': {
      const items = documents.filter((d) => inRange(d.submitted_at, from, to) && (!dept || svcDept(d.service_id) === dept))
      const rows = Object.entries(DOC_TYPES).map(([t, label]) => { const g = items.filter((d) => d.document_type === t); const rel = g.filter((d) => d.released_at); return { document_type: label, total: g.length, released: g.filter((d) => d.status === 'released').length, rejected: g.filter((d) => d.status === 'rejected').length, open: g.filter((d) => !['released', 'rejected'].includes(d.status)).length, overdue: g.filter(documentOverdue).length, average_processing_days: rel.length ? Math.round(rel.reduce((s, d) => s + (new Date(d.released_at!).getTime() - new Date(d.submitted_at).getTime()) / 86400000, 0) / rel.length * 10) / 10 : null } }).filter((r) => r.total)
      return { ...base, description: 'Document applications by type with processing time.',
        summary: [{ label: 'Applications', value: items.length }, { label: 'Released', value: items.filter((d) => d.status === 'released').length }, { label: 'Open', value: rows.reduce((s, r) => s + r.open, 0) }, { label: 'Overdue', value: rows.reduce((s, r) => s + r.overdue, 0) }],
        chart: { type: 'bar', x: 'document_type', series: [{ key: 'released', label: 'Released' }, { key: 'open', label: 'Open' }], data: rows },
        columns: cols({ document_type: 'Document type', total: 'Total', released: 'Released', rejected: 'Rejected', open: 'Open', overdue: 'Overdue', average_processing_days: 'Avg. processing (days)' }), rows }
    }
    case 'program-summary': {
      const today = ymd(new Date())
      const rows = Object.entries(PROGRAMS).map(([p, label]) => { const g = programRecords.filter((r) => r.program === p); return { program: label + (['tb', 'rti_sti_hiv'].includes(p) ? ' (confidential, counts only)' : ''), enrolled_in_period: g.filter((r) => inRange(r.enrolled_at, from, to)).length, active: g.filter((r) => r.status === 'active').length, completed: g.filter((r) => r.status === 'completed').length, defaulted: g.filter((r) => r.status === 'defaulted').length, missed_follow_ups: g.filter((r) => r.status === 'active' && r.next_follow_up && r.next_follow_up < today).length } })
      return { ...base, description: 'Program enrollment and follow-up status. Confidential programs are reported as counts only.',
        summary: [{ label: 'Enrolled in period', value: rows.reduce((s, r) => s + r.enrolled_in_period, 0) }, { label: 'Active enrollees', value: rows.reduce((s, r) => s + r.active, 0) }, { label: 'Completed', value: rows.reduce((s, r) => s + r.completed, 0) }, { label: 'Missed follow-ups', value: rows.reduce((s, r) => s + r.missed_follow_ups, 0) }],
        chart: { type: 'bar', x: 'program', series: [{ key: 'active', label: 'Active' }, { key: 'enrolled_in_period', label: 'Enrolled in period' }], data: rows },
        columns: cols({ program: 'Program', enrolled_in_period: 'Enrolled in period', active: 'Active', completed: 'Completed', defaulted: 'Defaulted', missed_follow_ups: 'Missed follow-ups' }), rows }
    }
    case 'laboratory-turnaround': {
      const items = labs.filter((l) => inRange(l.stamps[0], from, to))
      const h = (l: (typeof labs)[number]) => (new Date(l.stamps[5]!).getTime() - new Date(l.stamps[0]!).getTime()) / 3600000
      const rows = [...new Set(items.map((l) => l.test_type))].map((t) => { const g = items.filter((l) => l.test_type === t); const rel = g.filter((l) => l.stamps[5]); return { test_type: t, total: g.length, released: rel.length, average_hours: rel.length ? Math.round(rel.reduce((s, l) => s + h(l), 0) / rel.length * 10) / 10 : null, within_target_pct: rel.length ? Math.round(rel.filter((l) => h(l) <= 72).length / rel.length * 1000) / 10 : null, overdue: g.filter((l) => l.status !== 'released' && Date.now() - new Date(l.stamps[0]!).getTime() > 72 * 3600000).length } }).sort((a, b) => b.total - a.total)
      const rel = items.filter((l) => l.stamps[5])
      return { ...base, description: 'Laboratory turnaround time from request to release (target: 72 hours). No result values are included.',
        summary: [{ label: 'Requests', value: items.length }, { label: 'Released', value: rel.length }, { label: 'Avg. turnaround (hrs)', value: rel.length ? Math.round(rel.reduce((s, l) => s + h(l), 0) / rel.length * 10) / 10 : '-' }, { label: 'Overdue', value: rows.reduce((s, r) => s + r.overdue, 0) }],
        chart: { type: 'bar', x: 'test_type', series: [{ key: 'average_hours', label: 'Avg. hours' }], data: rows },
        columns: cols({ test_type: 'Test', total: 'Requests', released: 'Released', average_hours: 'Avg. turnaround (hrs)', within_target_pct: 'Within target (%)', overdue: 'Overdue' }), rows }
    }
    default: {
      const items = feedback.filter((f) => inRange(f.created_at, from, to) && (!dept || svcDept(f.service_id) === dept))
      const rows = services.map((s) => { const g = items.filter((f) => f.service_id === s.id); const r = g.filter((f) => f.rating); return { service: s.name, total: g.length, average_rating: r.length ? Math.round(r.reduce((x, f) => x + f.rating!, 0) / r.length * 100) / 100 : null, complaints: g.filter((f) => f.type === 'complaint').length, suggestions: g.filter((f) => f.type === 'suggestion').length, resolved: g.filter((f) => f.status === 'resolved').length } }).filter((r) => r.total).sort((a, b) => b.total - a.total)
      const rated = items.filter((f) => f.rating)
      return { ...base, description: 'Ratings, complaints and suggestions per service.',
        summary: [{ label: 'Feedback received', value: items.length }, { label: 'Average rating', value: rated.length ? Math.round(rated.reduce((x, f) => x + f.rating!, 0) / rated.length * 100) / 100 : '-' }, { label: 'Complaints', value: items.filter((f) => f.type === 'complaint').length }, { label: 'Resolved', value: items.filter((f) => f.status === 'resolved').length }],
        chart: { type: 'bar', x: 'rating', series: [{ key: 'total', label: 'Responses' }], data: [1, 2, 3, 4, 5].map((r) => ({ rating: `${r} star`, total: items.filter((f) => f.rating === r).length })) },
        columns: cols({ service: 'Service', total: 'Feedback', average_rating: 'Avg. rating', complaints: 'Complaints', suggestions: 'Suggestions', resolved: 'Resolved' }), rows }
    }
  }
}

const csv = (report: ReturnType<typeof buildReport>) =>
  [report.columns.map((c) => c.label).join(','), ...report.rows.map((r) => report.columns.map((c) => JSON.stringify((r as Record<string, unknown>)[c.key] ?? '')).join(','))].join('\n')

function presentAnnouncement(a: (typeof announcements)[number]) {
  const nowIso = new Date().toISOString()
  const state = !a.is_published ? 'draft' : a.expires_at && a.expires_at < nowIso ? 'expired' : a.publish_at && a.publish_at > nowIso ? 'scheduled' : 'live'
  return { ...a, state }
}

const renderTemplate = (text: string | null) => (text ? PLACEHOLDERS.reduce((t, p) => t.split(p).join(SAMPLE[p]), text) : null)

export const systemHandlers = [
  // ---------------------------------------------------------------- reports
  admin('get', '/reports', () => ok(Object.entries(REPORTS).map(([type, label]) => ({ type, label })))),
  admin('get', '/reports/:type/export', ({ params, request }) => {
    const url = new URL(request.url)
    const report = buildReport(String(params.type), url)
    const format = url.searchParams.get('format') ?? 'csv'
    audit('exported', 'reports', `Exported ${report.title} (${format})`, { format })
    // The mock always returns CSV content (real PDF/XLSX files come from Laravel)
    return new HttpResponse(csv(report), { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': `attachment; filename="healthup-${params.type}-${report.period.from}-to-${report.period.to}${format === 'csv' ? '' : '-mock'}.csv"` } })
  }),
  admin('get', '/reports/:type', ({ params, request }) => (REPORTS[String(params.type)] ? ok(buildReport(String(params.type), new URL(request.url))) : notFound())),

  // ---------------------------------------------------------------- announcements
  admin('get', '/announcements', ({ request }) => HttpResponse.json(paginate(announcements.map(presentAnnouncement), new URL(request.url), {
    search: (a) => `${a.title} ${a.body}`, filters: { audience: eq((a) => a.audience), priority: eq((a) => a.priority), state: eq((a) => a.state) },
    sorts: { created_at: (a) => a.created_at, publish_at: (a) => a.publish_at, title: (a) => a.title }, defaultSort: 'created_at', defaultDirection: 'desc',
  }))),
  admin('post', '/announcements', async ({ request }) => {
    const b = (await request.json()) as Partial<(typeof announcements)[number]>
    const a = { id: announcements.length + 1, title: b.title!, body: b.body!, audience: b.audience ?? 'all', priority: b.priority ?? 'normal', publish_at: b.publish_at ?? null, expires_at: b.expires_at ?? null, is_published: b.is_published ?? false, author: staffName(staff.find((s) => s.id === currentUserId())), created_at: new Date().toISOString(), updated_at: new Date().toISOString() }
    announcements.unshift(a as (typeof announcements)[number])
    return json({ data: presentAnnouncement(a as (typeof announcements)[number]) }, 201)
  }),
  admin('put', '/announcements/:id', async ({ params, request }) => {
    const a = announcements.find((x) => x.id === Number(params.id))
    if (!a) return notFound()
    Object.assign(a, await request.json(), { updated_at: new Date().toISOString() })
    return ok(presentAnnouncement(a))
  }),
  admin('patch', '/announcements/:id/publish', async ({ params, request }) => {
    const a = announcements.find((x) => x.id === Number(params.id))
    if (!a) return notFound()
    a.is_published = ((await request.json()) as { is_published: boolean }).is_published
    return ok(presentAnnouncement(a))
  }),
  admin('delete', '/announcements/:id', ({ params }) => {
    const i = announcements.findIndex((x) => x.id === Number(params.id))
    if (i >= 0) announcements.splice(i, 1)
    return noContent()
  }),

  // ---------------------------------------------------------------- templates & logs
  admin('get', '/notification-templates', () => HttpResponse.json({ data: templates.map((t) => ({ ...t, preview: { subject: renderTemplate(t.subject), body: renderTemplate(t.body)! } })), meta: { placeholders: PLACEHOLDERS } })),
  admin('put', '/notification-templates/:id', async ({ params, request }) => {
    const t = templates.find((x) => x.id === Number(params.id))
    if (!t) return notFound()
    const b = (await request.json()) as { subject?: string | null; body: string; is_active: boolean }
    if (t.channel === 'email' && !b.subject) return validationError({ subject: ['The subject field is required.'] })
    Object.assign(t, b, { updated_at: new Date().toISOString() })
    return ok({ ...t, preview: { subject: renderTemplate(t.subject), body: renderTemplate(t.body)! } })
  }),
  admin('get', '/notifications/logs', ({ request }) => HttpResponse.json(paginate(notificationLogs, new URL(request.url), {
    search: (l) => `${l.recipient} ${l.template_key}`, filters: { channel: eq((l) => l.channel), status: eq((l) => l.status) }, date: (l) => l.sent_at,
    sorts: { sent_at: (l) => l.sent_at, channel: (l) => l.channel, status: (l) => l.status }, defaultSort: 'sent_at', defaultDirection: 'desc',
  }))),

  // ---------------------------------------------------------------- audit (read-only)
  admin('get', '/audit-logs/filters', () => ok({ actions: [...new Set(auditLogs.map((l) => l.action))].sort(), modules: [...new Set(auditLogs.map((l) => l.module))].sort() })),
  admin('get', '/audit-logs/export', () => {
    audit('exported', 'audit', 'Exported audit trail (csv)')
    const rows = auditLogs.map((l) => [l.id, l.created_at, staffName(staff.find((s) => s.id === l.user_id)) ?? 'System', l.action, l.module, JSON.stringify(l.description), l.ip_address].join(','))
    return new HttpResponse(['ID,Date/time,User,Action,Module,Description,IP address', ...rows].join('\n'), { headers: { 'Content-Type': 'text/csv', 'Content-Disposition': 'attachment; filename="healthup-audit-trail.csv"' } })
  }),
  admin('get', '/audit-logs', ({ request }) => HttpResponse.json(paginate(auditLogs, new URL(request.url), {
    search: (l) => `${l.description} ${l.action} ${l.module}`, filters: { user_id: eq((l) => l.user_id), action: eq((l) => l.action), module: eq((l) => l.module), ip_address: eq((l) => l.ip_address) },
    date: (l) => l.created_at, sorts: { created_at: (l) => l.created_at, action: (l) => l.action, module: (l) => l.module }, defaultSort: 'created_at', defaultDirection: 'desc',
  }, (l) => presentAudit(l, false)))),
  admin('get', '/audit-logs/:id', ({ params }) => { const l = auditLogs.find((x) => x.id === Number(params.id)); return l ? ok(presentAudit(l, true)) : notFound() }),
  admin('get', '/login-activities', ({ request }) => HttpResponse.json(paginate(loginActivities, new URL(request.url), {
    search: (a) => `${a.email_attempted} ${a.ip_address}`, filters: { status: eq((a) => a.status), user_id: eq((a) => a.user_id) }, date: (a) => a.created_at,
    sorts: { created_at: (a) => a.created_at, status: (a) => a.status }, defaultSort: 'created_at', defaultDirection: 'desc',
  }, (a) => ({ ...a, user: userRef(a.user_id) })))),

  // ---------------------------------------------------------------- settings
  admin('get', '/settings', () => HttpResponse.json({ data: settings, meta: { logo_url: null } })),
  admin('put', '/settings/:group', async ({ params, request }) => {
    const group = settings[String(params.group)]
    if (!group) return notFound()
    const body = (await request.json()) as Record<string, unknown>
    if (params.group === 'security' && Number(body.max_login_attempts) < 3) return validationError({ max_login_attempts: ['The max login attempts field must be at least 3.'] })
    Object.entries(body).forEach(([key, value]) => { const item = group.find((i) => i.key === key); if (item) item.value = value })
    audit('updated', 'settings', `Updated ${params.group} settings`, body)
    return HttpResponse.json({ data: settings, meta: { logo_url: null } })
  }),
  admin('post', '/settings/logo', () => validationError({ logo: ['Logo upload needs the real backend (VITE_USE_MOCKS=false).'] })),

  // ---------------------------------------------------------------- backups
  admin('get', '/backups', ({ request }) => HttpResponse.json(paginate(backups, new URL(request.url), { sorts: { created_at: (b) => b.created_at, size_bytes: (b) => b.size_bytes }, defaultSort: 'created_at', defaultDirection: 'desc' }))),
  admin('post', '/backups', async ({ request }) => {
    if (((await request.json()) as { password: string }).password !== currentPassword()) return passwordError()
    const b = { id: backups.length + 10, file_name: null as string | null, disk: 'local', size_bytes: null as number | null, type: 'manual' as const, status: 'running' as 'running' | 'success', error: null, created_by: staffName(staff.find((s) => s.id === currentUserId())), created_at: new Date().toISOString(), completed_at: null as string | null }
    backups.unshift(b as unknown as (typeof backups)[number])
    setTimeout(() => Object.assign(b, { status: 'success', file_name: `healthup-backups-${ymd(new Date())}-manual.zip`, size_bytes: 1_861_337, completed_at: new Date().toISOString() }), 6000)
    audit('backup_created', 'backups', 'Started a manual database backup')
    return json({ data: b, message: 'Backup started. It runs in the background queue.' }, 202)
  }),
  admin('post', '/backups/:id/download-link', async ({ params, request }) => {
    if (((await request.json()) as { password: string }).password !== currentPassword()) return passwordError()
    return ok({ url: `${location.origin}/api/v1/admin/backups/${params.id}/download?signature=mock`, expires_in_seconds: 300 })
  }),
  admin('get', '/backups/:id/download', ({ params }) => new HttpResponse('Mock backup file. Real backups are produced by spatie/laravel-backup.', { headers: { 'Content-Type': 'application/zip', 'Content-Disposition': `attachment; filename="healthup-backup-${params.id}-mock.zip"` } })),
  admin('delete', '/backups/:id', async ({ params, request }) => {
    if (((await request.json()) as { password: string }).password !== currentPassword()) return passwordError()
    const i = backups.findIndex((b) => b.id === Number(params.id))
    if (i >= 0) backups.splice(i, 1)
    return noContent()
  }),

  // ---------------------------------------------------------------- feedback
  admin('get', '/feedback/stats', () => {
    const rated = feedback.filter((f) => f.rating)
    const count = <K extends string>(get: (f: (typeof feedback)[number]) => K) => feedback.reduce<Record<string, number>>((acc, f) => ({ ...acc, [get(f)]: (acc[get(f)] ?? 0) + 1 }), {})
    return ok({
      total: feedback.length, average_rating: rated.length ? Math.round(rated.reduce((s, f) => s + f.rating!, 0) / rated.length * 100) / 100 : null,
      by_type: count((f) => f.type), by_status: count((f) => f.status),
      rating_distribution: [1, 2, 3, 4, 5].map((r) => ({ rating: r, total: feedback.filter((f) => f.rating === r).length })),
      average_rating_per_service: services.map((s) => { const g = rated.filter((f) => f.service_id === s.id); return { service: s.name, average: g.length ? Math.round(g.reduce((x, f) => x + f.rating!, 0) / g.length * 100) / 100 : 0, count: g.length } }).filter((r) => r.count).sort((a, b) => b.count - a.count),
      complaints_per_month: Array.from({ length: 6 }, (_, i) => {
        const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i)
        const key = ymd(d).slice(0, 7)
        const g = feedback.filter((f) => f.created_at.startsWith(key))
        return { month: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), complaints: g.filter((f) => f.type === 'complaint').length, suggestions: g.filter((f) => f.type === 'suggestion').length, ratings: g.filter((f) => f.type === 'rating').length }
      }),
    })
  }),
  admin('get', '/feedback', ({ request }) => HttpResponse.json(paginate(feedback, new URL(request.url), {
    search: (f) => `${f.subject} ${f.message}`, filters: { type: eq((f) => f.type), rating: eq((f) => f.rating), status: eq((f) => f.status), healthcare_service_id: eq((f) => f.service_id) },
    date: (f) => f.created_at, sorts: { created_at: (f) => f.created_at, rating: (f) => f.rating, status: (f) => f.status }, defaultSort: 'created_at', defaultDirection: 'desc',
  }, (f) => presentFeedback(f, false)))),
  admin('get', '/feedback/:id', ({ params }) => { const f = feedback.find((x) => x.id === Number(params.id)); return f ? ok(presentFeedback(f, true)) : notFound() }),
  admin('patch', '/feedback/:id', async ({ params, request }) => {
    const f = feedback.find((x) => x.id === Number(params.id))
    if (!f) return notFound()
    const b = (await request.json()) as { status: (typeof feedback)[number]['status']; response?: string | null }
    if (b.status === 'resolved' && !b.response) return validationError({ response: ['Write a response before marking the feedback as resolved.'] })
    Object.assign(f, { status: b.status, response: b.response ?? f.response, handled_by: currentUserId(), responded_at: b.response ? new Date().toISOString() : f.responded_at })
    return ok(presentFeedback(f, true))
  }),
]

function presentFeedback(f: (typeof feedback)[number], detail: boolean) {
  const p = patients.find((x) => x.id === f.patient_id)
  return {
    id: f.id, type: f.type, rating: f.rating, subject: f.subject, message: detail ? f.message : f.message.slice(0, 120), service: services.find((s) => s.id === f.service_id)?.name ?? null,
    patient: p ? { patient_code: p.patient_code, masked_name: maskName(p.first_name, p.last_name, p.middle_name) } : null, status: f.status, response: f.response,
    handled_by: detail ? staffName(staff.find((s) => s.id === f.handled_by)) : null, responded_at: f.responded_at, created_at: f.created_at,
  }
}
