import { HttpResponse } from 'msw'
import {
  CONFIDENTIAL_PROGRAMS, DOC_TYPES, LAB_STAGES, PROGRAMS, appointments, auditLogs, consultations, departments, documentDue, documentOverdue, documents,
  labs, maskName, nextRequirementId, patients, programRecords, services, staff, staffName, ymd, type MockDocument, type MockLab, type MockService,
} from '../data/db'
import { eq, paginate } from '../list'
import { validationError } from '../utils'
import { admin, currentUserId, json, noContent, notFound, ok, unprocessable } from './helpers'

const TARGET = 72
const deptOf = (id: number) => departments.find((d) => d.id === id)
const patientOf = (id: number | null) => patients.find((p) => p.id === id)

function presentService(s: MockService, withReqs = false) {
  const d = deptOf(s.department_id)!
  const { requirements, department_id: _d, ...rest } = s
  void _d
  return { ...rest, department: { id: d.id, code: d.code, name: d.name }, requirements_count: requirements.length, ...(withReqs ? { requirements: [...requirements].sort((a, b) => a.sort_order - b.sort_order) } : {}) }
}

const presentAppointment = (a: (typeof appointments)[number]) => {
  const p = patientOf(a.patient_id)!
  const s = services.find((x) => x.id === a.service_id)!
  const st = staff.find((x) => x.id === a.assigned_staff_id)
  return {
    id: a.id, reference_no: a.reference_no, patient: { id: p.id, patient_code: p.patient_code, masked_name: maskName(p.first_name, p.last_name, p.middle_name) },
    service: { id: s.id, name: s.name, category: s.category, department: deptOf(s.department_id)?.name ?? null }, assigned_staff: st ? { id: st.id, name: staffName(st)! } : null,
    scheduled_date: a.scheduled_date, scheduled_time: a.scheduled_time, status: a.status, source: a.source, remarks: a.remarks, cancellation_reason: a.cancellation_reason,
    cancelled_at: a.cancelled_at, cancelled_by: staffName(staff.find((x) => x.id === a.cancelled_by)), created_at: a.created_at,
  }
}

const hours = (a: string, b: string) => Math.round(((new Date(b).getTime() - new Date(a).getTime()) / 3600_000) * 10) / 10
const labOverdue = (l: MockLab) => l.status !== 'released' && Date.now() - new Date(l.stamps[0]!).getTime() > TARGET * 3600_000
const presentLab = (l: MockLab) => ({
  id: l.id, reference_no: l.reference_no, test_type: l.test_type, status: l.status, patient_code: patientOf(l.patient_id)?.patient_code ?? null,
  requested_by: staffName(staff.find((s) => s.id === l.requested_by)), stages: Object.fromEntries(LAB_STAGES.map((st, i) => [st, l.stamps[i]])),
  turnaround_hours: l.stamps[5] ? hours(l.stamps[0]!, l.stamps[5]) : null, age_hours: l.stamps[5] ? null : hours(l.stamps[0]!, new Date().toISOString()),
  is_overdue: labOverdue(l), requested_at: l.stamps[0]!,
})

const splitMask = (name: string) => { const [f, ...r] = name.split(' '); return maskName(f, r.join(' ')) }
const presentDoc = (d: MockDocument) => ({
  id: d.id, reference_no: d.reference_no, applicant_name: splitMask(d.applicant_name), document_type: d.document_type, document_label: DOC_TYPES[d.document_type],
  status: d.status, submitted_at: d.submitted_at, released_at: d.released_at, due_at: documentDue(d)?.toISOString() ?? null, is_overdue: documentOverdue(d),
})

function aggregates(program: string) {
  const rows = programRecords.filter((r) => r.program === program)
  const today = ymd(new Date())
  return {
    total: rows.length,
    by_status: rows.reduce<Record<string, number>>((acc, r) => ({ ...acc, [r.status]: (acc[r.status] ?? 0) + 1 }), {}),
    missed_follow_ups: rows.filter((r) => r.status === 'active' && r.next_follow_up && r.next_follow_up < today).length,
    enrollments_by_month: Array.from({ length: 6 }, (_, i) => {
      const d = new Date(); d.setDate(1); d.setMonth(d.getMonth() - 5 + i)
      const key = ymd(d).slice(0, 7)
      return { month: key, label: d.toLocaleDateString('en-US', { month: 'short', year: 'numeric' }), total: rows.filter((r) => r.enrolled_at.startsWith(key)).length }
    }),
  }
}

export const operationsHandlers = [
  // ---------------------------------------------------------------- services
  admin('get', '/services', ({ request }) => HttpResponse.json(paginate(services, new URL(request.url), {
    search: (s) => `${s.name} ${s.code}`,
    filters: { department_id: eq((s) => s.department_id), category: eq((s) => s.category), is_available: (s, v) => s.is_available === ['1', 'true'].includes(v) },
    sorts: { name: (s) => s.name, code: (s) => s.code, category: (s) => s.category, updated_at: (s) => s.updated_at }, defaultSort: 'name', defaultDirection: 'asc',
  }, (s) => presentService(s)))),
  admin('get', '/services/:id', ({ params }) => { const s = services.find((x) => x.id === Number(params.id)); return s ? ok(presentService(s, true)) : notFound() }),
  admin('get', '/services/:id/requirements', ({ params }) => { const s = services.find((x) => x.id === Number(params.id)); return s ? ok(s.requirements) : notFound() }),
  admin('post', '/services', async ({ request }) => {
    const b = (await request.json()) as MockService
    if (services.some((s) => s.code === b.code)) return validationError({ code: ['The code has already been taken.'] })
    const s: MockService = { ...b, id: services.length + 1, is_available: b.is_available ?? true, requirements: [], updated_at: new Date().toISOString() }
    services.push(s)
    return json({ data: presentService(s, true) }, 201)
  }),
  admin('put', '/services/:id', async ({ params, request }) => {
    const s = services.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    Object.assign(s, await request.json(), { updated_at: new Date().toISOString() })
    return ok(presentService(s, true))
  }),
  admin('patch', '/services/:id/availability', async ({ params, request }) => {
    const s = services.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    s.is_available = ((await request.json()) as { is_available: boolean }).is_available
    return ok(presentService(s))
  }),
  admin('post', '/services/:id/requirements', async ({ params, request }) => {
    const s = services.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    const b = (await request.json()) as { name: string; description?: string; is_mandatory?: boolean }
    const r = { id: nextRequirementId(), name: b.name, description: b.description ?? null, is_mandatory: b.is_mandatory ?? true, sort_order: s.requirements.length + 1 }
    s.requirements.push(r)
    return json({ data: r }, 201)
  }),
  admin('put', '/services/:id/requirements/reorder', async ({ params, request }) => {
    const s = services.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    const { ids } = (await request.json()) as { ids: number[] }
    ids.forEach((id, i) => { const r = s.requirements.find((x) => x.id === id); if (r) r.sort_order = i + 1 })
    return ok([...s.requirements].sort((a, b) => a.sort_order - b.sort_order))
  }),
  admin('put', '/services/:id/requirements/:rid', async ({ params, request }) => {
    const r = services.find((x) => x.id === Number(params.id))?.requirements.find((x) => x.id === Number(params.rid))
    if (!r) return notFound()
    Object.assign(r, await request.json())
    return ok(r)
  }),
  admin('delete', '/services/:id/requirements/:rid', ({ params }) => {
    const s = services.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    s.requirements = s.requirements.filter((r) => r.id !== Number(params.rid))
    return noContent()
  }),

  // ---------------------------------------------------------------- appointments
  admin('get', '/appointments/calendar', ({ request }) => {
    const url = new URL(request.url)
    const month = url.searchParams.get('month') ?? ymd(new Date()).slice(0, 7)
    const serviceId = Number(url.searchParams.get('healthcare_service_id')) || null
    const [y, m] = month.split('-').map(Number)
    const count = new Date(y, m, 0).getDate()
    const pool = services.filter((s) => s.is_available && s.slots_per_day && (!serviceId || s.id === serviceId))
    const days = Array.from({ length: count }, (_, i) => {
      const d = new Date(y, m - 1, i + 1)
      const date = ymd(d)
      const wd = ['sun', 'mon', 'tue', 'wed', 'thu', 'fri', 'sat'][d.getDay()]
      const items = appointments.filter((a) => a.scheduled_date === date && (!serviceId || a.service_id === serviceId))
      const capacity = pool.filter((s) => s.operating_days.includes(wd)).reduce((sum, s) => sum + (s.slots_per_day ?? 0), 0)
      const booked = items.filter((a) => a.status !== 'cancelled').length
      return { date, total: items.length, booked, by_status: items.reduce<Record<string, number>>((acc, a) => ({ ...acc, [a.status]: (acc[a.status] ?? 0) + 1 }), {}), capacity, utilization: capacity ? Math.round((booked / capacity) * 1000) / 10 : null }
    })
    return ok({ month, days })
  }),
  admin('get', '/appointments', ({ request }) => HttpResponse.json(paginate(appointments, new URL(request.url), {
    search: (a) => `${a.reference_no} ${patientOf(a.patient_id)?.patient_code}`,
    filters: { status: eq((a) => a.status), source: eq((a) => a.source), healthcare_service_id: eq((a) => a.service_id), assigned_staff_id: eq((a) => a.assigned_staff_id), department_id: (a, v) => String(services.find((s) => s.id === a.service_id)?.department_id) === v },
    date: (a) => a.scheduled_date,
    sorts: { scheduled_date: (a) => a.scheduled_date + a.scheduled_time, reference_no: (a) => a.reference_no, status: (a) => a.status, created_at: (a) => a.created_at },
    defaultSort: 'scheduled_date', defaultDirection: 'desc',
  }, presentAppointment))),
  admin('get', '/appointments/:id', ({ params }) => { const a = appointments.find((x) => x.id === Number(params.id)); return a ? ok(presentAppointment(a)) : notFound() }),
  admin('patch', '/appointments/:id/cancel', async ({ params, request }) => {
    const a = appointments.find((x) => x.id === Number(params.id))
    if (!a) return notFound()
    const { reason } = (await request.json()) as { reason: string }
    if (!reason || reason.trim().length < 5) return validationError({ reason: ['The reason must be at least 5 characters.'] })
    if (!['pending', 'approved', 'rescheduled'].includes(a.status)) return unprocessable(`A ${a.status} appointment can no longer be cancelled.`)
    Object.assign(a, { status: 'cancelled', cancellation_reason: reason, cancelled_at: new Date().toISOString(), cancelled_by: currentUserId() })
    auditLogs.push({ id: auditLogs.length + 1, action: 'cancelled', module: 'appointments', description: `Cancelled appointment ${a.reference_no}`, subject_type: 'Appointment', subject_id: a.id, user_id: currentUserId(), ip_address: '127.0.0.1', user_agent: navigator.userAgent, old_values: { status: 'approved' }, new_values: { status: 'cancelled', reason }, created_at: new Date().toISOString() })
    return ok(presentAppointment(a))
  }),

  // ---------------------------------------------------------------- consultations
  admin('get', '/consultations/stats', ({ request }) => {
    const url = new URL(request.url)
    const to = url.searchParams.get('to') ?? ymd(new Date())
    const from = url.searchParams.get('from') ?? ymd(new Date(new Date(to).getTime() - 29 * 86400000))
    const rows = consultations.filter((c) => c.consultation_date.slice(0, 10) >= from && c.consultation_date.slice(0, 10) <= to)
    const perDay: { date: string; total: number }[] = []
    for (let d = new Date(from + 'T00:00:00'); ymd(d) <= to; d.setDate(d.getDate() + 1)) perDay.push({ date: ymd(d), total: rows.filter((c) => c.consultation_date.slice(0, 10) === ymd(d)).length })
    const byDept = departments.map((d) => ({ department: d.name, total: rows.filter((c) => c.department_id === d.id).length })).filter((r) => r.total).sort((a, b) => b.total - a.total)
    return ok({ from, to, total: rows.length, confidential: rows.filter((c) => c.is_confidential).length, by_status: rows.reduce<Record<string, number>>((acc, c) => ({ ...acc, [c.status]: (acc[c.status] ?? 0) + 1 }), {}), per_department: byDept, per_day: perDay })
  }),
  admin('get', '/consultations', ({ request }) => HttpResponse.json(paginate(consultations, new URL(request.url), {
    search: (c) => (c.is_confidential ? '' : patientOf(c.patient_id)?.patient_code ?? ''),
    filters: { department_id: eq((c) => c.department_id), attended_by: eq((c) => c.attended_by), status: eq((c) => c.status) },
    date: (c) => c.consultation_date,
    sorts: { consultation_date: (c) => c.consultation_date, status: (c) => c.status }, defaultSort: 'consultation_date', defaultDirection: 'desc',
  }, (c) => ({
    id: c.id, consultation_date: c.consultation_date, department: deptOf(c.department_id)?.name ?? null, attending_staff: c.is_confidential ? null : staffName(staff.find((s) => s.id === c.attended_by)),
    patient_code: c.is_confidential ? null : patientOf(c.patient_id)?.patient_code ?? null, is_confidential: c.is_confidential, label: c.is_confidential ? 'Confidential record' : null,
    source: c.appointment_id ? 'appointment' : 'walk_in', status: c.status,
  })))),

  // ---------------------------------------------------------------- laboratory
  admin('get', '/laboratory-requests/stats', ({ request }) => {
    const url = new URL(request.url)
    const from = url.searchParams.get('from'); const to = url.searchParams.get('to')
    const rows = labs.filter((l) => (!from || l.stamps[0]!.slice(0, 10) >= from) && (!to || l.stamps[0]!.slice(0, 10) <= to))
    const avg = (items: MockLab[]) => { const r = items.filter((l) => l.stamps[5]); return r.length ? Math.round((r.reduce((s, l) => s + hours(l.stamps[0]!, l.stamps[5]!), 0) / r.length) * 10) / 10 : null }
    const types = [...new Set(rows.map((l) => l.test_type))]
    return ok({
      target_hours: TARGET, total: rows.length, by_status: Object.fromEntries(LAB_STAGES.map((s) => [s, rows.filter((l) => l.status === s).length])),
      average_turnaround_hours: avg(rows), overdue: rows.filter(labOverdue).length,
      by_test_type: types.map((t) => { const g = rows.filter((l) => l.test_type === t); return { test_type: t, total: g.length, released: g.filter((l) => l.stamps[5]).length, average_turnaround_hours: avg(g) } }).sort((a, b) => b.total - a.total),
    })
  }),
  admin('get', '/laboratory-requests', ({ request }) => HttpResponse.json(paginate(labs, new URL(request.url), {
    search: (l) => `${l.reference_no} ${l.test_type} ${patientOf(l.patient_id)?.patient_code}`,
    filters: { status: eq((l) => l.status), test_type: eq((l) => l.test_type), overdue: (l, v) => (['1', 'true'].includes(v) ? labOverdue(l) : true) },
    date: (l) => l.stamps[0],
    sorts: { created_at: (l) => l.stamps[0], reference_no: (l) => l.reference_no, status: (l) => LAB_STAGES.indexOf(l.status), test_type: (l) => l.test_type }, defaultSort: 'created_at', defaultDirection: 'desc',
  }, presentLab))),

  // ---------------------------------------------------------------- programs
  admin('get', '/programs/summary', () => {
    const today = ymd(new Date()); const week = ymd(new Date(Date.now() + 7 * 86400000)); const month = today.slice(0, 8) + '01'
    return ok(Object.entries(PROGRAMS).map(([program, label]) => {
      const rows = programRecords.filter((r) => r.program === program)
      const active = rows.filter((r) => r.status === 'active')
      return { program, label, is_confidential: CONFIDENTIAL_PROGRAMS.includes(program), total: rows.length, active: active.length, new_this_month: rows.filter((r) => r.enrolled_at >= month).length,
        follow_ups_this_week: active.filter((r) => r.next_follow_up && r.next_follow_up >= today && r.next_follow_up <= week).length, missed_follow_ups: active.filter((r) => r.next_follow_up && r.next_follow_up < today).length }
    }))
  }),
  admin('get', '/programs/:program/records', ({ params, request }) => {
    const program = String(params.program)
    if (!PROGRAMS[program]) return notFound()
    if (CONFIDENTIAL_PROGRAMS.includes(program)) return HttpResponse.json({ confidential: true, message: 'Records of this program are confidential. Only aggregate counts are available to administrators.', data: [], aggregates: aggregates(program) })
    const today = ymd(new Date()); const week = ymd(new Date(Date.now() + 7 * 86400000))
    const page = paginate(programRecords.filter((r) => r.program === program), new URL(request.url), {
      search: (r) => patientOf(r.patient_id)?.patient_code ?? '',
      filters: { status: eq((r) => r.status), barangay: (r, v) => patientOf(r.patient_id)?.barangay === v, follow_up: (r, v) => r.status === 'active' && !!r.next_follow_up && (v === 'missed' ? r.next_follow_up < today : r.next_follow_up >= today && r.next_follow_up <= week) },
      sorts: { enrolled_at: (r) => r.enrolled_at, next_follow_up: (r) => r.next_follow_up, status: (r) => r.status }, defaultSort: 'enrolled_at', defaultDirection: 'desc',
    }, (r) => {
      const p = patientOf(r.patient_id)!
      return { id: r.id, patient_code: p.patient_code, masked_name: maskName(p.first_name, p.last_name, p.middle_name), barangay: p.barangay, status: r.status, enrolled_at: r.enrolled_at, next_follow_up: r.next_follow_up,
        follow_up_state: r.status !== 'active' || !r.next_follow_up ? null : r.next_follow_up < today ? 'missed' : r.next_follow_up <= week ? 'due' : 'scheduled' }
    })
    return HttpResponse.json({ confidential: false, ...page })
  }),
  admin('get', '/programs/:program/stats', ({ params }) => {
    const program = String(params.program)
    if (!PROGRAMS[program]) return notFound()
    const confidential = CONFIDENTIAL_PROGRAMS.includes(program)
    const byBarangay = confidential ? undefined : Object.entries(programRecords.filter((r) => r.program === program).reduce<Record<string, number>>((acc, r) => { const b = patientOf(r.patient_id)!.barangay; return { ...acc, [b]: (acc[b] ?? 0) + 1 } }, {}))
      .map(([barangay, total]) => ({ barangay, total })).sort((a, b) => b.total - a.total).slice(0, 12)
    return ok({ program, label: PROGRAMS[program], is_confidential: confidential, ...aggregates(program), ...(byBarangay ? { by_barangay: byBarangay } : {}) })
  }),

  // ---------------------------------------------------------------- documents
  admin('get', '/document-applications/stats', () => ok({
    total: documents.length,
    by_status: Object.fromEntries(['pending', 'processing', 'for_approval', 'approved', 'rejected', 'released'].map((s) => [s, documents.filter((d) => d.status === s).length])),
    overdue: documents.filter(documentOverdue).length,
    per_type: Object.entries(DOC_TYPES).map(([type, label]) => {
      const g = documents.filter((d) => d.document_type === type)
      const rel = g.filter((d) => d.released_at)
      return { document_type: type, label, total: g.length, open: g.filter((d) => !['released', 'rejected'].includes(d.status)).length, overdue: g.filter(documentOverdue).length,
        processing_days_target: services.find((s) => s.id === g[0]?.service_id)?.processing_days ?? null,
        average_processing_days: rel.length ? Math.round((rel.reduce((s, d) => s + (new Date(d.released_at!).getTime() - new Date(d.submitted_at).getTime()) / 86400000, 0) / rel.length) * 10) / 10 : null }
    }),
  })),
  admin('get', '/document-applications', ({ request }) => HttpResponse.json(paginate(documents, new URL(request.url), {
    search: (d) => `${d.reference_no} ${d.applicant_name}`,
    filters: { document_type: eq((d) => d.document_type), status: eq((d) => d.status), overdue: (d, v) => (['1', 'true'].includes(v) ? documentOverdue(d) : true) },
    date: (d) => d.submitted_at,
    sorts: { submitted_at: (d) => d.submitted_at, reference_no: (d) => d.reference_no, status: (d) => d.status, document_type: (d) => d.document_type }, defaultSort: 'submitted_at', defaultDirection: 'desc',
  }, presentDoc))),
  admin('get', '/document-applications/:id', ({ params }) => {
    const d = documents.find((x) => x.id === Number(params.id))
    if (!d) return notFound()
    const s = services.find((x) => x.id === d.service_id)
    const ml = d.document_type === 'medico_legal'
    return ok({
      ...presentDoc(d), applicant_name: ml ? splitMask(d.applicant_name) : d.applicant_name, patient_code: patientOf(d.patient_id)?.patient_code ?? null,
      service: s ? { id: s.id, name: s.name, department: deptOf(s.department_id)?.name ?? null, processing_days: s.processing_days } : null,
      processed_by: staffName(staff.find((x) => x.id === d.processed_by)), approved_by: staffName(staff.find((x) => x.id === d.approved_by)), remarks: ml ? null : d.remarks,
      timeline: d.timeline, files: (s?.requirements ?? []).map((r, i) => ({ id: d.id * 100 + i, requirement: r.name, original_name: ml ? null : `${r.name.toLowerCase().replace(/\W+/g, '-')}.pdf`, uploaded_at: d.submitted_at })),
      is_medico_legal: ml,
    })
  }),
]
