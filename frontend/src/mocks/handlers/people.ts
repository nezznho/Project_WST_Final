import { HttpResponse } from 'msw'
import type { Department } from '@/features/roles/types'
import { ALL_PERMISSION_GROUPS, BARANGAYS, ageOf, appointments, auditLogs, consultations, departments, documents, labs, maskName, maskPhone, patients, programRecords, PROGRAMS, CONFIDENTIAL_PROGRAMS, DOC_TYPES, roles, services, staff, staffName, type MockPatient, type MockStaff } from '../data/db'
import { bool, eq, paginate } from '../list'
import { validationError } from '../utils'
import { admin, currentUserId, json, noContent, notFound, ok, unprocessable } from './helpers'

const dept = (id: number | null) => {
  const d = departments.find((x) => x.id === id)
  return d ? { id: d.id, code: d.code, name: d.name } : null
}

function presentStaff(s: MockStaff, detail = false) {
  const role = roles.find((r) => r.name === s.role)
  return {
    id: s.id, first_name: s.first_name, middle_name: s.middle_name, last_name: s.last_name, suffix: s.suffix, full_name: staffName(s)!,
    email: s.email, username: s.username, contact_number: s.contact_number, user_type: s.user_type, department: dept(s.department_id),
    position: s.position, employee_id: s.employee_id, status: s.status, is_locked: false, must_change_password: s.must_change_password, role: s.role,
    direct_permissions: s.direct_permissions, effective_permissions: detail ? [...new Set([...(role?.permissions ?? []), ...s.direct_permissions])].sort() : undefined,
    is_self: s.id === currentUserId(), last_login_at: s.last_login_at, created_at: s.created_at,
  }
}

function log(action: string, module: string, description: string, old: Record<string, unknown> | null = null, nw: Record<string, unknown> | null = null) {
  auditLogs.push({ id: auditLogs.length + 1, action, module, description, subject_type: null, subject_id: null, user_id: currentUserId(), ip_address: '127.0.0.1', user_agent: navigator.userAgent, old_values: old, new_values: nw, created_at: new Date().toISOString() })
}

const activeSuperAdmins = () => staff.filter((s) => s.role === 'super_admin' && s.status === 'active')
const tempPassword = () => `Tmp${Math.random().toString(36).slice(2, 7)}${Math.floor(1000 + Math.random() * 9000)}`

function presentPatientRow(p: MockPatient) {
  return { id: p.id, patient_code: p.patient_code, masked_name: maskName(p.first_name, p.last_name, p.middle_name), sex: p.sex, age: ageOf(p.birthdate), barangay: p.barangay, masked_contact: maskPhone(p.contact_number), registration_status: p.registration_status, has_account: p.user_id !== null, registered_at: p.created_at }
}

function presentPatient(p: MockPatient) {
  const appts = appointments.filter((a) => a.patient_id === p.id).sort((a, b) => b.scheduled_date.localeCompare(a.scheduled_date))
  const cons = consultations.filter((c) => c.patient_id === p.id && !c.is_confidential).sort((a, b) => b.consultation_date.localeCompare(a.consultation_date))
  const lab = labs.filter((l) => l.patient_id === p.id)
  const progs = programRecords.filter((r) => r.patient_id === p.id && !CONFIDENTIAL_PROGRAMS.includes(r.program))
  const docs = documents.filter((d) => d.patient_id === p.id && d.document_type !== 'medico_legal')
  const today = new Date().toISOString().slice(0, 10)
  return {
    id: p.id, patient_code: p.patient_code, first_name: p.first_name, middle_name: p.middle_name, last_name: p.last_name, suffix: p.suffix,
    full_name: [p.first_name, p.middle_name, p.last_name, p.suffix].filter(Boolean).join(' '), sex: p.sex, birthdate: p.birthdate, age: ageOf(p.birthdate),
    civil_status: p.civil_status, contact_number: p.contact_number, email: p.email, barangay: p.barangay, purok_street: p.purok_street, philhealth_no: p.philhealth_no,
    registration_status: p.registration_status, verification_remarks: p.verification_remarks, verified_at: p.verified_at,
    registered_by: staffName(staff.find((s) => s.id === p.registered_by)), registered_at: p.created_at,
    account: p.user_id ? { id: p.user_id, username: `${p.first_name.toLowerCase()}${p.id}`, email: p.email ?? `patient${p.id}@example.com`, status: p.account_status, last_login_at: null, created_at: p.created_at } : null,
    service_summary: {
      appointments: { total: appts.length, completed: appts.filter((a) => a.status === 'completed').length, upcoming: appts.filter((a) => a.scheduled_date > today && ['pending', 'approved', 'rescheduled'].includes(a.status)).length, last_date: appts[0]?.scheduled_date ?? null,
        recent: appts.slice(0, 10).map((a) => ({ id: a.id, reference_no: a.reference_no, service: services.find((s) => s.id === a.service_id)?.name ?? null, date: a.scheduled_date, status: a.status })) },
      consultations: { total: cons.length, last_date: cons[0]?.consultation_date ?? null, recent: cons.slice(0, 10).map((c) => ({ id: c.id, department: departments.find((d) => d.id === c.department_id)?.name ?? null, date: c.consultation_date, status: c.status })) },
      laboratory_requests: { total: lab.length, pending: lab.filter((l) => l.status !== 'released').length, last_date: lab[0]?.stamps[0] ?? null, recent: lab.slice(0, 10).map((l) => ({ id: l.id, reference_no: l.reference_no, test_type: l.test_type, status: l.status, requested_at: l.stamps[0]!, released_at: l.stamps[5] })) },
      program_enrollments: { total: progs.length, active: progs.filter((r) => r.status === 'active').length, items: progs.map((r) => ({ id: r.id, program: r.program, label: PROGRAMS[r.program], status: r.status, enrolled_at: r.enrolled_at, next_follow_up: r.next_follow_up })) },
      document_applications: { total: docs.length, last_date: docs[0]?.submitted_at ?? null, recent: docs.slice(0, 10).map((d) => ({ id: d.id, reference_no: d.reference_no, document_type: d.document_type, label: DOC_TYPES[d.document_type], status: d.status, submitted_at: d.submitted_at })) },
      confidential_note: 'Confidential records (TB-DOTS, RTI/STI/HIV-AIDS, medico-legal) are not shown in admin views.',
    },
  }
}

export const peopleHandlers = [
  // ---------------------------------------------------------------- staff
  admin('get', '/staff', ({ request }) => HttpResponse.json(paginate(staff, new URL(request.url), {
    search: (s) => `${s.first_name} ${s.last_name} ${s.email} ${s.username} ${s.employee_id} ${s.position}`,
    filters: { department_id: eq((s) => s.department_id), status: eq((s) => s.status), role: eq((s) => s.role) },
    sorts: { name: (s) => s.last_name, email: (s) => s.email, position: (s) => s.position, status: (s) => s.status, last_login_at: (s) => s.last_login_at, created_at: (s) => s.created_at },
    defaultSort: 'name', defaultDirection: 'asc',
  }, (s) => presentStaff(s)))),

  admin('get', '/staff/:id', ({ params }) => {
    const s = staff.find((x) => x.id === Number(params.id))
    return s ? ok(presentStaff(s, true)) : notFound()
  }),

  admin('post', '/staff', async ({ request }) => {
    const b = (await request.json()) as Record<string, string>
    if (staff.some((s) => s.email === b.email)) return validationError({ email: ['The email has already been taken.'] })
    if (staff.some((s) => s.username === b.username)) return validationError({ username: ['The username has already been taken.'] })
    const temp = b.password_mode === 'invite' ? tempPassword() : null
    const s: MockStaff = { id: staff.length + 100, first_name: b.first_name, middle_name: b.middle_name || null, last_name: b.last_name, suffix: b.suffix || null, email: b.email, username: b.username, contact_number: b.contact_number || null, user_type: b.role === 'super_admin' ? 'super_admin' : 'staff', department_id: Number(b.department_id), position: b.position, employee_id: b.employee_id || null, status: 'active', must_change_password: true, role: b.role, direct_permissions: [], last_login_at: null, created_at: new Date().toISOString() }
    staff.push(s)
    log('created', 'users', `Created staff account of ${staffName(s)}`, null, { role: s.role })
    return json({ data: presentStaff(s), meta: { temporary_password: temp } }, 201)
  }),

  admin('put', '/staff/:id', async ({ params, request }) => {
    const s = staff.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    const b = (await request.json()) as Record<string, string>
    if (b.role && b.role !== s.role && s.role === 'super_admin') {
      if (s.id === currentUserId()) return unprocessable('You cannot remove your own Super Admin role.')
      if (activeSuperAdmins().length <= 1) return unprocessable('This is the last active Super Admin; assign another Super Admin first.')
    }
    Object.assign(s, { ...b, department_id: Number(b.department_id), role: b.role ?? s.role, user_type: (b.role ?? s.role) === 'super_admin' ? 'super_admin' : 'staff' })
    log('updated', 'users', `Updated ${staffName(s)}`)
    return ok(presentStaff(s))
  }),

  admin('patch', '/staff/:id/status', async ({ params, request }) => {
    const s = staff.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    const { status } = (await request.json()) as { status: MockStaff['status'] }
    if (status !== 'active' && s.id === currentUserId()) return HttpResponse.json({ message: 'You cannot deactivate or suspend your own account.' }, { status: 403 })
    if (status !== 'active' && s.role === 'super_admin' && activeSuperAdmins().length <= 1) return HttpResponse.json({ message: 'This is the last active Super Admin and cannot be deactivated.' }, { status: 403 })
    s.status = status
    log(status === 'active' ? 'reactivated' : 'deactivated', 'staff', `${status === 'active' ? 'Reactivated' : 'Deactivated'} account of ${staffName(s)}`, null, { status })
    return ok(presentStaff(s))
  }),

  admin('post', '/staff/:id/reset-password', ({ params }) => {
    const s = staff.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    s.must_change_password = true
    log('password_reset', 'staff', `Reset password of ${staffName(s)}`)
    return ok(null, { message: `Password reset. ${s.first_name} must change it on next sign-in.`, temporary_password: tempPassword() })
  }),

  admin('put', '/staff/:id/permissions', async ({ params, request }) => {
    const s = staff.find((x) => x.id === Number(params.id))
    if (!s) return notFound()
    const { permissions } = (await request.json()) as { permissions: string[] }
    if (s.role === 'super_admin' && permissions.includes('programs.view_confidential')) return validationError({ permissions: ['Super Admin accounts cannot be given confidential program access (least privilege).'] })
    s.direct_permissions = permissions
    log('permissions_changed', 'staff', `Updated direct permissions of ${staffName(s)}`, null, { permissions })
    return ok(presentStaff(s, true))
  }),

  // ---------------------------------------------------------------- roles & permissions
  admin('get', '/roles', () => ok(roles.map((r) => ({ ...r, users_count: staff.filter((s) => s.role === r.name).length + (r.name === 'citizen' ? patients.filter((p) => p.user_id).length : 0) })))),
  admin('get', '/permissions', () => ok(ALL_PERMISSION_GROUPS)),
  admin('post', '/roles', async ({ request }) => {
    const b = (await request.json()) as { name: string; description?: string; permissions?: string[] }
    const name = b.name.trim().toLowerCase().replace(/\s+/g, '_')
    if (roles.some((r) => r.name === name)) return unprocessable(`A role named "${name}" already exists.`)
    const role = { id: roles.length + 1, name, label: name.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()), description: b.description ?? null, is_system: false, is_locked: false, users_count: 0, permissions: b.permissions ?? [] }
    roles.push(role)
    log('created', 'roles', `Created role "${name}"`)
    return json({ data: role }, 201)
  }),
  admin('put', '/roles/:id', async ({ params, request }) => {
    const role = roles.find((r) => r.id === Number(params.id))
    if (!role) return notFound()
    Object.assign(role, await request.json())
    return ok(role)
  }),
  admin('delete', '/roles/:id', ({ params }) => {
    const i = roles.findIndex((r) => r.id === Number(params.id))
    if (i < 0) return notFound()
    if (roles[i].is_system) return unprocessable('System roles cannot be deleted.')
    if (staff.some((s) => s.role === roles[i].name)) return unprocessable('Reassign the users of this role before deleting it.')
    roles.splice(i, 1)
    return noContent()
  }),
  admin('put', '/roles/:id/permissions', async ({ params, request }) => {
    const role = roles.find((r) => r.id === Number(params.id))
    if (!role) return notFound()
    if (role.is_locked) return unprocessable("The Super Admin role's permissions are fixed by the system.")
    role.permissions = ((await request.json()) as { permissions: string[] }).permissions
    log('permissions_changed', 'roles', `Updated permissions of role "${role.name}"`)
    return ok(role)
  }),

  // ---------------------------------------------------------------- departments
  admin('get', '/departments', ({ request }) => {
    const activeOnly = new URL(request.url).searchParams.get('active') === '1'
    return ok(departments.filter((d) => !activeOnly || d.is_active).map((d) => ({ ...d, staff_count: staff.filter((s) => s.department_id === d.id && s.status === 'active').length })).sort((a, b) => a.name.localeCompare(b.name)))
  }),
  admin('post', '/departments', async ({ request }) => {
    const b = (await request.json()) as Department
    if (departments.some((d) => d.code === b.code.toUpperCase())) return validationError({ code: ['The code has already been taken.'] })
    const d = { ...b, id: departments.length + 1, code: b.code.toUpperCase(), staff_count: 0 }
    departments.push(d)
    return json({ data: d }, 201)
  }),
  admin('put', '/departments/:id', async ({ params, request }) => {
    const d = departments.find((x) => x.id === Number(params.id))
    if (!d) return notFound()
    Object.assign(d, await request.json())
    return ok(d)
  }),

  // ---------------------------------------------------------------- patients
  admin('get', '/patients/barangays', () => ok(BARANGAYS)),
  admin('get', '/patients', ({ request }) => HttpResponse.json(paginate(patients, new URL(request.url), {
    search: (p) => `${p.patient_code} ${p.first_name} ${p.last_name}`,
    filters: { barangay: eq((p) => p.barangay), registration_status: eq((p) => p.registration_status), sex: eq((p) => p.sex), has_account: bool((p) => p.user_id !== null) },
    date: (p) => p.created_at,
    sorts: { patient_code: (p) => p.patient_code, name: (p) => p.last_name, barangay: (p) => p.barangay, registered_at: (p) => p.created_at, status: (p) => p.registration_status },
    defaultSort: 'registered_at', defaultDirection: 'desc',
  }, presentPatientRow))),

  admin('get', '/patients/:id', ({ params }) => {
    const p = patients.find((x) => x.id === Number(params.id))
    if (!p) return notFound()
    log('viewed', 'patients', `Viewed full profile of ${p.patient_code}`)
    return ok(presentPatient(p))
  }),
  admin('put', '/patients/:id', async ({ params, request }) => {
    const p = patients.find((x) => x.id === Number(params.id))
    if (!p) return notFound()
    Object.assign(p, await request.json())
    log('updated', 'patients', `Updated patient ${p.patient_code}`)
    return ok(presentPatient(p))
  }),
  admin('patch', '/patients/:id/verification', async ({ params, request }) => {
    const p = patients.find((x) => x.id === Number(params.id))
    if (!p) return notFound()
    const b = (await request.json()) as { status: 'verified' | 'rejected'; remarks?: string }
    if (b.status === 'rejected' && !b.remarks) return validationError({ remarks: ['Give a reason when rejecting a registration.'] })
    Object.assign(p, { registration_status: b.status, verification_remarks: b.remarks ?? null, verified_at: b.status === 'verified' ? new Date().toISOString() : null })
    log(b.status, 'patients', `${b.status === 'verified' ? 'Verified' : 'Rejected'} registration of ${p.patient_code}`)
    return ok(presentPatientRow(p))
  }),
  admin('patch', '/patients/:id/account-status', async ({ params, request }) => {
    const p = patients.find((x) => x.id === Number(params.id))
    if (!p) return notFound()
    if (!p.user_id) return validationError({ status: ['This patient has no linked citizen account.'] })
    p.account_status = ((await request.json()) as { status: MockPatient['account_status'] }).status
    return ok({ id: p.user_id, status: p.account_status })
  }),
]
