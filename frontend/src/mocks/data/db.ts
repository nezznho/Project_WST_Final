/**
 * In-memory mock database for VITE_USE_MOCKS=true.
 * Generated with a seeded random generator, so the data is the same on every load.
 * Shapes follow the Laravel API Resources exactly.
 */
import type { Department, Role } from '@/features/roles/types'
import { PERMISSION_CATALOG, STAFF_PERMISSIONS, SUPER_ADMIN_PERMISSIONS } from './permissions'

// ------------------------------------------------------------------ helpers

let seed = 20261107
export function rand() {
  seed |= 0
  seed = (seed + 0x6d2b79f5) | 0
  let t = Math.imul(seed ^ (seed >>> 15), 1 | seed)
  t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t
  return ((t ^ (t >>> 14)) >>> 0) / 4294967296
}
export const pick = <T,>(items: readonly T[]): T => items[Math.floor(rand() * items.length)]
export const int = (min: number, max: number) => min + Math.floor(rand() * (max - min + 1))
const chance = (p: number) => rand() < p

const DAY = 86_400_000
export const now = () => new Date()
export const daysFromNow = (d: number, hour = 9) => {
  const x = new Date()
  x.setHours(hour, int(0, 59), 0, 0)
  return new Date(x.getTime() + d * DAY)
}
export const iso = (d: Date) => d.toISOString()
export const ymd = (d: Date) => `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
/** Skewed toward recent dates, like the backend seeder. */
const recentDays = (span: number) => Math.floor(span * (1 - Math.sqrt(rand())))

export const maskName = (first: string, last: string, middle?: string | null) =>
  [first && `${first[0].toUpperCase()}***`, last && `${last[0].toUpperCase()}**`, middle && `${middle[0].toUpperCase()}.`].filter(Boolean).join(' ')
export const maskPhone = (p: string | null) => (p ? `${p.slice(0, 2)}** *** ${p.slice(-4)}` : null)
export const maskEmail = (e: string | null) => (e ? `${e[0]}***@${e.split('@')[1]}` : null)

const MALE = ['Juan', 'Jose', 'Mark', 'Christian', 'Rodel', 'Ramon', 'Carlo', 'Miguel', 'Angelo', 'Joshua', 'Renato', 'Emmanuel', 'Danilo', 'Jerome', 'Paolo', 'Noel']
const FEMALE = ['Maria', 'Ana', 'Kristine', 'Jasmine', 'Angelica', 'Rosario', 'Liza', 'Marites', 'Jocelyn', 'Camille', 'Joy', 'Lorna', 'Grace', 'Cristina', 'Mylene', 'Precious']
const SURNAMES = ['Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Mendoza', 'Bautista', 'Villanueva', 'Ramos', 'Aquino', 'Castillo', 'Navarro', 'Fernandez', 'Gonzales', 'Torres', 'Flores', 'Mercado', 'Manalo', 'Salazar', 'Pascual', 'Magbanua', 'Fajardo', 'Soriano', 'Valdez', 'Umali']
export const BARANGAYS = ['Anilao', 'Aplaya', 'Bagumbayan I', 'Bagumbayan II', 'Batangan', 'Bukal', 'Camantigue', 'Carmundo', 'Cawayan', 'Dayhagan', 'Formon', 'Hagan', 'Hagupit', 'Ipil', 'Kaligtasan', 'Labasan', 'Labonan', 'Libertad', 'Lisap', 'Luna', 'Malitbog', 'Mapang', 'Masaguisi', 'Mina de Oro', 'Morente', 'Ogbot', 'Orconuma', 'Poblacion', 'Polusahi', 'Sagana', 'San Isidro', 'San Jose', 'San Juan', 'Santa Cruz', 'Sigange', 'Tawas']
const phone = () => `09${pick(['17', '18', '27', '56', '77', '95', '98'])}${String(int(1000000, 9999999))}`
const fullName = (f: string, m: string | null, l: string) => [f, m ? `${m[0]}.` : null, l].filter(Boolean).join(' ')

// ------------------------------------------------------------------ departments & services

const DEPTS: [string, string][] = [
  ['OPD', 'Outpatient'], ['LAB', 'Laboratory'], ['RAB', 'Rabies Control'], ['TBD', 'TB-DOTS'], ['RSH', 'RTI/STI/HIV-AIDS'], ['IMM', 'Immunization'], ['MAT', 'Maternal Health'],
  ['FPL', 'Family Planning'], ['CHH', 'Child Health'], ['NUT', 'Nutrition'], ['DEN', 'Dental'], ['SAN', 'Sanitation'], ['MLG', 'Medico-Legal'], ['REC', 'Records/Admin'],
]
export const departments: Department[] = DEPTS.map(([code, name], i) => ({ id: i + 1, code, name, description: `${name} unit`, is_active: true, staff_count: 0 }))
const deptByCode = (code: string) => departments.find((d) => d.code === code)!

type Cat = 'consultation' | 'laboratory' | 'program' | 'document'
export interface MockService {
  id: number; code: string; name: string; description: string | null; category: Cat; department_id: number; is_available: boolean; requires_appointment: boolean
  fee: number | null; processing_days: number | null; operating_days: string[]; slots_per_day: number | null; updated_at: string
  requirements: { id: number; name: string; description: string | null; is_mandatory: boolean; sort_order: number }[]
}
const WEEK = ['mon', 'tue', 'wed', 'thu', 'fri']
const SVC: [string, string, string, Cat, boolean, number | null, number | null, number | null, string[] | null, string[]][] = [
  ['OPD', 'OPD-CONS', 'General Consultation', 'consultation', true, null, null, 40, null, ['Valid ID or Barangay Certificate']],
  ['LAB', 'LAB-CBC', 'Complete Blood Count', 'laboratory', true, 150, 1, 30, null, ['Laboratory request from physician']],
  ['LAB', 'LAB-UA', 'Urinalysis', 'laboratory', true, 80, 1, 30, null, ['Laboratory request from physician']],
  ['RAB', 'RAB-ABT', 'Animal Bite Treatment', 'program', false, null, null, 25, null, ['Valid ID']],
  ['TBD', 'TB-DOTS', 'TB-DOTS Enrollment', 'program', true, null, null, 10, null, ['Physician referral']],
  ['IMM', 'IMM-EPI', 'Routine Immunization', 'program', true, null, null, 30, ['wed'], ['Child immunization record']],
  ['MAT', 'MAT-PNC', 'Prenatal Check-up', 'program', true, null, null, 25, ['tue', 'thu'], ['Mother and child book']],
  ['CHH', 'CHH-WCC', 'Well-Child Check-up', 'program', true, null, null, 20, null, []],
  ['DEN', 'DEN-CHK', 'Dental Check-up', 'consultation', true, null, null, 15, null, []],
  ['SAN', 'SAN-PRM', 'Sanitary Permit', 'document', false, 300, 5, null, null, ['Business permit application', 'Health certificates of food handlers']],
  ['SAN', 'SAN-HC', 'Health Certificate', 'document', false, 100, 3, null, null, ['Valid ID', 'Chest X-ray result', 'Stool examination result']],
  ['MLG', 'MLG-CERT', 'Medico-Legal Certificate', 'document', false, null, 3, null, null, ['Police blotter or request letter']],
  ['REC', 'REC-MC', 'Medical Certificate', 'document', false, 50, 1, null, null, ['Valid ID']],
  ['REC', 'REC-DTH', 'Death Certificate (MHO part)', 'document', false, null, 2, null, null, ['Certificate of death form']],
]
let reqId = 1
export const services: MockService[] = SVC.map(([dept, code, name, category, appt, fee, days, slots, opDays, reqs], i) => ({
  id: i + 1, code, name, description: `${name} offered by the MHO.`, category, department_id: deptByCode(dept).id, is_available: true, requires_appointment: appt,
  fee, processing_days: days, operating_days: opDays ?? WEEK, slots_per_day: slots, updated_at: iso(daysFromNow(-30)),
  requirements: reqs.map((r, j) => ({ id: reqId++, name: r, description: null, is_mandatory: true, sort_order: j + 1 })),
}))
export const nextRequirementId = () => reqId++

// ------------------------------------------------------------------ roles & staff

export const roles: Role[] = [
  { id: 1, name: 'super_admin', label: 'Super Admin', description: 'System administrator of HealthUP', is_system: true, is_locked: true, users_count: 0, permissions: SUPER_ADMIN_PERMISSIONS },
  { id: 2, name: 'staff', label: 'Staff', description: 'MHO personnel; department permissions are added per account', is_system: true, is_locked: false, users_count: 0, permissions: STAFF_PERMISSIONS },
  { id: 3, name: 'citizen', label: 'Citizen', description: 'Patient / citizen portal account', is_system: true, is_locked: false, users_count: 0, permissions: [] },
]

export interface MockStaff {
  id: number; first_name: string; middle_name: string | null; last_name: string; suffix: string | null; email: string; username: string; contact_number: string | null
  user_type: 'super_admin' | 'staff'; department_id: number | null; position: string | null; employee_id: string | null; status: 'active' | 'inactive' | 'suspended'
  must_change_password: boolean; role: string; direct_permissions: string[]; last_login_at: string | null; created_at: string
}
const POSITIONS = ['Nurse II', 'Nurse I', 'Midwife II', 'Medical Technologist I', 'Sanitary Inspector I', 'Dentist II', 'Records Officer', 'Program Coordinator']
export const staff: MockStaff[] = [
  { id: 1, first_name: 'System', middle_name: null, last_name: 'Administrator', suffix: null, email: 'admin@healthup.local', username: 'superadmin', contact_number: null, user_type: 'super_admin', department_id: 14, position: 'System Administrator', employee_id: 'MHO-0000', status: 'active', must_change_password: false, role: 'super_admin', direct_permissions: [], last_login_at: iso(daysFromNow(-1)), created_at: iso(daysFromNow(-200)) },
  { id: 2, first_name: 'Maria', middle_name: 'Santos', last_name: 'Reyes', suffix: null, email: 'newadmin@healthup.local', username: 'mreyes', contact_number: phone(), user_type: 'super_admin', department_id: 14, position: 'Administrative Officer', employee_id: 'MHO-0001', status: 'active', must_change_password: true, role: 'super_admin', direct_permissions: [], last_login_at: null, created_at: iso(daysFromNow(-3)) },
]
departments.forEach((d) => {
  for (let k = 0; k < 2; k++) {
    const sex = pick(['m', 'f'])
    const first = pick(sex === 'm' ? MALE : FEMALE)
    const last = pick(SURNAMES)
    const id = staff.length + 1
    const username = `${first.toLowerCase().replace(/\s/g, '')}.${last.toLowerCase().replace(/\s/g, '')}${id}`
    staff.push({
      id, first_name: first, middle_name: pick(SURNAMES), last_name: last, suffix: null, email: id === 3 ? 'nurse@healthup.local' : `${username}@healthup.local`, username: id === 3 ? 'jmendoza' : username,
      contact_number: phone(), user_type: 'staff', department_id: d.id, position: pick(POSITIONS), employee_id: `MHO-${String(id).padStart(4, '0')}`,
      status: id % 13 === 0 ? 'inactive' : 'active', must_change_password: false, role: 'staff',
      direct_permissions: ['TBD', 'RSH'].includes(d.code) ? ['programs.view_confidential'] : [], last_login_at: iso(daysFromNow(-int(0, 20), int(8, 17))), created_at: iso(daysFromNow(-int(60, 400))),
    })
  }
})
export const staffName = (s: MockStaff | undefined) => (s ? fullName(s.first_name, s.middle_name, s.last_name) : null)

// ------------------------------------------------------------------ patients

export interface MockPatient {
  id: number; patient_code: string; user_id: number | null; first_name: string; middle_name: string | null; last_name: string; suffix: string | null
  sex: 'male' | 'female'; birthdate: string; civil_status: string | null; contact_number: string | null; email: string | null; barangay: string; purok_street: string | null
  philhealth_no: string | null; registration_status: 'pending' | 'verified' | 'rejected'; verification_remarks: string | null; verified_at: string | null
  registered_by: number | null; created_at: string; account_status: 'active' | 'inactive' | 'suspended'
}
export const patients: MockPatient[] = Array.from({ length: 200 }, (_, i) => {
  const sex = pick(['male', 'female'] as const)
  const first = pick(sex === 'male' ? MALE : FEMALE)
  const last = pick(SURNAMES)
  const ago = recentDays(180)
  const status = ago <= 10 && chance(0.55) ? 'pending' : chance(0.03) ? 'rejected' : 'verified'
  const created = daysFromNow(-ago, int(8, 16))
  return {
    id: i + 1, patient_code: '', user_id: chance(0.13) ? 1000 + i : null, first_name: first, middle_name: chance(0.8) ? pick(SURNAMES) : null, last_name: last, suffix: null, sex,
    birthdate: ymd(daysFromNow(-int(200, 30000))), civil_status: pick(['single', 'married', 'married', 'widowed']), contact_number: chance(0.85) ? phone() : null,
    email: chance(0.4) ? `${first.toLowerCase()}.${last.toLowerCase().replace(/\s/g, '')}${i}@gmail.com` : null, barangay: pick(BARANGAYS), purok_street: `Purok ${int(1, 7)}`,
    philhealth_no: chance(0.6) ? `${int(10, 99)}-${int(100000000, 999999999)}-${int(0, 9)}` : null, registration_status: status,
    verification_remarks: status === 'rejected' ? 'Duplicate registration' : null, verified_at: status === 'verified' ? iso(new Date(created.getTime() + 6 * 3600_000)) : null,
    registered_by: status === 'pending' ? null : pick(staff).id, created_at: iso(created), account_status: 'active',
  } satisfies MockPatient
})
  .sort((a, b) => a.created_at.localeCompare(b.created_at))
  .map((p, i) => ({ ...p, id: i + 1, patient_code: `HUP-${p.created_at.slice(0, 4)}-${String(i + 1).padStart(6, '0')}` }))
export const verifiedPatients = () => patients.filter((p) => p.registration_status === 'verified')
export const ageOf = (birthdate: string) => Math.floor((Date.now() - new Date(birthdate).getTime()) / (365.25 * DAY))

// ------------------------------------------------------------------ operations

let ref = 0
const reference = (prefix: string, d: Date) => `${prefix}-${String(d.getFullYear()).slice(2)}${String(d.getMonth() + 1).padStart(2, '0')}-${String(++ref).padStart(6, '0')}`
const staffOf = (deptId: number) => pick(staff.filter((s) => s.department_id === deptId && s.user_type === 'staff'))

export interface MockAppointment {
  id: number; reference_no: string; patient_id: number; service_id: number; assigned_staff_id: number | null; scheduled_date: string; scheduled_time: string
  status: 'pending' | 'approved' | 'rescheduled' | 'completed' | 'cancelled' | 'no_show'; source: 'online' | 'walk_in'; remarks: string | null
  cancellation_reason: string | null; cancelled_at: string | null; cancelled_by: number | null; created_at: string
}
export const appointments: MockAppointment[] = []
const bookable = services.filter((s) => s.requires_appointment && s.category !== 'document')
for (let d = -120; d <= 14; d++) {
  const day = daysFromNow(d)
  if (day.getDay() === 0) continue
  const count = Math.round(int(3, 8) * (day.getDay() === 6 ? 0.4 : 1))
  for (let k = 0; k < count; k++) {
    const svc = pick(bookable)
    const status: MockAppointment['status'] = d > 0 ? pick(['pending', 'approved', 'approved', 'rescheduled', 'cancelled']) : d === 0 ? pick(['approved', 'pending', 'completed']) : pick(['completed', 'completed', 'completed', 'completed', 'completed', 'no_show', 'cancelled'])
    appointments.push({
      id: appointments.length + 1, reference_no: reference('APT', day), patient_id: pick(verifiedPatients()).id, service_id: svc.id,
      assigned_staff_id: ['approved', 'completed', 'no_show'].includes(status) ? staffOf(svc.department_id)?.id ?? null : null,
      scheduled_date: ymd(day), scheduled_time: pick(['08:00', '08:30', '09:00', '10:00', '13:00', '14:00']), status, source: chance(0.65) ? 'online' : 'walk_in', remarks: null,
      cancellation_reason: status === 'cancelled' ? pick(['Patient request', 'Schedule conflict']) : null, cancelled_at: status === 'cancelled' ? iso(daysFromNow(d - 1)) : null,
      cancelled_by: null, created_at: iso(daysFromNow(d - int(1, 7))),
    })
  }
}

export interface MockConsultation { id: number; patient_id: number; appointment_id: number | null; department_id: number; attended_by: number | null; consultation_date: string; is_confidential: boolean; status: 'ongoing' | 'completed' | 'referred' }
export const consultations: MockConsultation[] = []
appointments.filter((a) => a.status === 'completed').forEach((a) => {
  const svc = services.find((s) => s.id === a.service_id)!
  if (svc.category === 'laboratory') return
  const dept = departments.find((d) => d.id === svc.department_id)!
  consultations.push({ id: consultations.length + 1, patient_id: a.patient_id, appointment_id: a.id, department_id: dept.id, attended_by: a.assigned_staff_id, consultation_date: `${a.scheduled_date}T0${int(1, 7)}:${int(10, 59)}:00.000Z`, is_confidential: ['TBD', 'RSH', 'MLG'].includes(dept.code), status: chance(0.9) ? 'completed' : 'referred' })
})
for (let i = 0; i < 150; i++) {
  const dept = pick(departments.filter((d) => ['OPD', 'RAB', 'TBD', 'RSH', 'MAT', 'DEN', 'MLG'].includes(d.code)))
  consultations.push({ id: consultations.length + 1, patient_id: pick(verifiedPatients()).id, appointment_id: null, department_id: dept.id, attended_by: staffOf(dept.id)?.id ?? null, consultation_date: iso(daysFromNow(-recentDays(120), int(8, 16))), is_confidential: ['TBD', 'RSH', 'MLG'].includes(dept.code), status: 'completed' })
}

export const LAB_STAGES = ['requested', 'sample_collected', 'processing', 'result_encoded', 'validated', 'released'] as const
export const LAB_COLS = ['created_at', 'sample_collected_at', 'processing_at', 'result_encoded_at', 'validated_at', 'released_at'] as const
export interface MockLab { id: number; reference_no: string; patient_id: number; requested_by: number; test_type: string; status: (typeof LAB_STAGES)[number]; stamps: (string | null)[] }
const TESTS = ['Complete Blood Count', 'Urinalysis', 'Fecalysis', 'Fasting Blood Sugar', 'Lipid Profile', 'Sputum AFB', 'Pregnancy Test', 'Blood Typing']
export const labs: MockLab[] = Array.from({ length: 220 }, (_, i) => {
  const created = new Date(Date.now() - recentDays(120) * DAY - int(0, 600) * 60_000)
  const ageH = (Date.now() - created.getTime()) / 3600_000
  const stage = ageH > 120 ? (chance(0.95) ? 5 : int(1, 3)) : ageH > 48 ? int(3, 5) : ageH > 12 ? int(1, 4) : int(0, 2)
  const stamps: (string | null)[] = [iso(created), null, null, null, null, null]
  let t = created.getTime()
  for (let s = 1; s <= stage; s++) { t = Math.min(t + int(30, 900) * 60_000, Date.now() - 60_000); stamps[s] = iso(new Date(t)) }
  return { id: i + 1, reference_no: reference('LAB', created), patient_id: pick(verifiedPatients()).id, requested_by: pick(staff).id, test_type: pick(TESTS), status: LAB_STAGES[stage], stamps }
})

export const PROGRAMS: Record<string, string> = { rabies: 'Rabies Control', tb: 'TB-DOTS', immunization: 'Immunization', maternal: 'Maternal Health', family_planning: 'Family Planning', child_health: 'Child Health', nutrition: 'Nutrition', dental: 'Dental', rti_sti_hiv: 'RTI/STI/HIV-AIDS' }
export const CONFIDENTIAL_PROGRAMS = ['tb', 'rti_sti_hiv']
export interface MockProgram { id: number; patient_id: number; program: string; status: 'active' | 'completed' | 'defaulted' | 'transferred'; enrolled_at: string; next_follow_up: string | null }
export const programRecords: MockProgram[] = []
Object.entries({ rabies: 40, tb: 20, immunization: 60, maternal: 35, family_planning: 30, child_health: 35, nutrition: 25, dental: 25, rti_sti_hiv: 10 }).forEach(([program, n]) => {
  for (let i = 0; i < n; i++) {
    const ago = int(0, 180)
    const status = ago > 120 && chance(0.45) ? pick(['completed', 'completed', 'defaulted', 'transferred'] as const) : 'active'
    programRecords.push({ id: programRecords.length + 1, patient_id: pick(verifiedPatients()).id, program, status, enrolled_at: ymd(daysFromNow(-ago)), next_follow_up: status === 'active' ? ymd(daysFromNow(int(-14, 30))) : null })
  }
})

export const DOC_TYPES: Record<string, string> = { medical_certificate: 'Medical Certificate', sanitary_permit: 'Sanitary Permit', health_certificate: 'Health Certificate', medico_legal: 'Medico-Legal Certificate', death_certificate_related: 'Death Certificate (MHO part)', exhumation: 'Exhumation Permit (MHO part)', cadaver_transfer: 'Cadaver Transfer (MHO part)', other: 'Other' }
const DOC_SERVICE: Record<string, string> = { medical_certificate: 'REC-MC', sanitary_permit: 'SAN-PRM', health_certificate: 'SAN-HC', medico_legal: 'MLG-CERT', death_certificate_related: 'REC-DTH' }
export interface MockDocument { id: number; reference_no: string; patient_id: number | null; service_id: number | null; applicant_name: string; document_type: string; status: string; submitted_at: string; released_at: string | null; processed_by: number | null; approved_by: number | null; remarks: string | null; timeline: { status: string; remarks: string | null; changed_by: string | null; at: string }[] }
export const documents: MockDocument[] = Array.from({ length: 130 }, (_, i) => {
  const type = pick(['medical_certificate', 'medical_certificate', 'medical_certificate', 'health_certificate', 'health_certificate', 'sanitary_permit', 'medico_legal', 'death_certificate_related', 'exhumation', 'other'])
  const svc = services.find((s) => s.code === DOC_SERVICE[type]) ?? null
  const submitted = new Date(Date.now() - recentDays(150) * DAY - int(0, 600) * 60_000)
  const days = svc?.processing_days ?? 3
  const age = (Date.now() - submitted.getTime()) / DAY
  const path = chance(0.07) ? ['pending', 'processing', 'rejected'] : ['pending', 'processing', 'for_approval', 'approved', 'released']
  const reach = age > days + 3 ? path.length - (chance(0.1) ? 3 : 1) : int(0, path.length - 1)
  const p = chance(0.8) ? pick(verifiedPatients()) : null
  let t = submitted.getTime()
  const timeline = path.slice(0, reach + 1).map((status, k) => {
    if (k > 0) t = Math.min(t + int(2, Math.max(3, days * 8)) * 3600_000, Date.now() - 600_000)
    return { status, remarks: k === 0 ? 'Application submitted' : null, changed_by: k === 0 ? null : staffName(pick(staff)), at: iso(new Date(t)) }
  })
  const status = path[reach]
  return {
    id: i + 1, reference_no: reference('DOC', submitted), patient_id: p?.id ?? null, service_id: svc?.id ?? null,
    applicant_name: p ? `${p.first_name} ${p.last_name}` : pick(['Bongabong Bakery', 'Mindoro Water Station', 'Ramon Fajardo']), document_type: type, status, submitted_at: iso(submitted),
    released_at: status === 'released' ? timeline[timeline.length - 1].at : null, processed_by: reach >= 1 ? pick(staff).id : null, approved_by: ['approved', 'released'].includes(status) ? 1 : null,
    remarks: status === 'rejected' ? 'Incomplete requirements' : null, timeline,
  }
})
export const documentDue = (d: MockDocument) => {
  const days = services.find((s) => s.id === d.service_id)?.processing_days
  return days ? new Date(new Date(d.submitted_at).getTime() + days * DAY) : null
}
export const documentOverdue = (d: MockDocument) => !['released', 'rejected'].includes(d.status) && (documentDue(d)?.getTime() ?? Infinity) < Date.now()

export interface MockFeedback { id: number; patient_id: number | null; type: 'rating' | 'complaint' | 'suggestion'; service_id: number | null; rating: number | null; subject: string; message: string; status: 'new' | 'in_review' | 'resolved' | 'dismissed'; response: string | null; handled_by: number | null; responded_at: string | null; created_at: string }
export const feedback: MockFeedback[] = Array.from({ length: 120 }, (_, i) => {
  const type = pick(['rating', 'rating', 'rating', 'complaint', 'suggestion'] as const)
  const created = daysFromNow(-recentDays(170), int(8, 20))
  const old = Date.now() - created.getTime() > 14 * DAY
  const status = old ? pick(['resolved', 'resolved', 'dismissed', 'in_review'] as const) : pick(['new', 'new', 'in_review', 'resolved'] as const)
  const subject = type === 'complaint' ? pick(['Long waiting time', 'Unclear requirements', 'Online slot unavailable']) : type === 'suggestion' ? pick(['Add more online slots', 'Send SMS reminders', 'Provide a queue display']) : pick(['Very accommodating staff', 'Fast and organized service', 'Clean facility'])
  return {
    id: i + 1, patient_id: pick(verifiedPatients()).id, type, service_id: pick(services).id, rating: type === 'rating' ? pick([5, 5, 5, 4, 4, 3, 2]) : type === 'complaint' ? pick([1, 2, 2, 3]) : null,
    subject, message: `${subject}. Submitted through the HealthUP citizen portal.`, status, response: ['resolved', 'dismissed'].includes(status) ? 'Thank you for your feedback. We forwarded this to the concerned unit.' : null,
    handled_by: status === 'new' ? null : 1, responded_at: ['resolved', 'dismissed'].includes(status) ? iso(new Date(created.getTime() + 2 * DAY)) : null, created_at: iso(created),
  }
})

// ------------------------------------------------------------------ communication, audit, settings, backups

export const announcements = [
  ['Free Anti-Rabies Vaccination Drive', 'Free anti-rabies vaccination for pets at the Municipal Gymnasium this Saturday.', 'citizens', 'high', -3, 10, true],
  ['Measles-Rubella Supplemental Immunization', 'Children 9 to 59 months old: visit your barangay health station.', 'all', 'high', -10, 20, true],
  ['Updated Health Certificate Requirements', 'Applicants must now submit a stool examination result taken within 3 months.', 'citizens', 'normal', -20, null, true],
  ['Staff Meeting: Monthly Program Review', 'All program coordinators: Friday, 2:00 PM, MHO conference room.', 'staff', 'normal', 2, 7, true],
  ['Holiday Schedule (Draft)', 'Draft announcement on clinic schedule during the holidays.', 'all', 'low', null, null, false],
  ['Dengue Awareness Month', 'Practice 4S: Search and destroy, Self-protection, Seek early consultation, Support fogging.', 'all', 'normal', -60, -30, true],
].map(([title, body, audience, priority, pub, exp, published], i) => ({
  id: i + 1, title: title as string, body: body as string, audience: audience as 'all' | 'staff' | 'citizens', priority: priority as 'low' | 'normal' | 'high',
  publish_at: pub === null ? null : iso(daysFromNow(pub as number)), expires_at: exp === null ? null : iso(daysFromNow(exp as number)), is_published: published as boolean,
  author: 'System Administrator', created_at: iso(daysFromNow(-int(1, 70))), updated_at: iso(daysFromNow(-1)),
}))

export const templates = [
  ['appointment_confirmed', 'in_app', 'Appointment confirmed', 'Hi {patient_name}, your {service_name} appointment on {appointment_date} at {appointment_time} is confirmed. Ref: {reference_no}.'],
  ['appointment_confirmed', 'sms', null, 'MHO Bongabong: {patient_name}, appt for {service_name} on {appointment_date} {appointment_time} confirmed. Ref {reference_no}.'],
  ['appointment_reminder', 'sms', null, 'MHO Bongabong reminder: {patient_name}, you have a {service_name} appointment tomorrow, {appointment_date}.'],
  ['document_status_changed', 'in_app', 'Document application update', 'Your {document_type} application {reference_no} is now {status}.'],
  ['registration_verified', 'email', 'Your HealthUP registration is verified', 'Good day {patient_name},\n\nYour registration is verified. Your Patient ID is {patient_code}.\n\n{mho_name}'],
  ['staff_account_created', 'email', 'Your HealthUP staff account', 'Good day,\n\nA HealthUP account was created for you.\n\n{mho_name}'],
].map(([key, channel, subject, body], i) => ({ id: i + 1, key: key as string, channel: channel as 'in_app' | 'email' | 'sms', subject: subject as string | null, body: body as string, is_active: true, updated_at: iso(daysFromNow(-10)) }))
export const PLACEHOLDERS = ['{patient_name}', '{patient_code}', '{appointment_date}', '{appointment_time}', '{service_name}', '{reference_no}', '{document_type}', '{status}', '{mho_name}', '{mho_contact}']
export const SAMPLE: Record<string, string> = { '{patient_name}': 'Juan Dela Cruz', '{patient_code}': 'HUP-2026-000123', '{appointment_date}': 'Nov 12, 2026', '{appointment_time}': '9:00 AM', '{service_name}': 'General Consultation', '{reference_no}': 'APT-2611-000045', '{document_type}': 'Medical Certificate', '{status}': 'approved', '{mho_name}': 'MHO Bongabong', '{mho_contact}': '(043) 000-0000' }

export const notificationLogs = Array.from({ length: 90 }, (_, i) => {
  const p = pick(patients)
  const channel = pick(['sms', 'sms', 'in_app', 'email'] as const)
  const status = chance(0.93) ? 'sent' : 'failed'
  return { id: i + 1, template_key: pick(['appointment_confirmed', 'appointment_reminder', 'document_status_changed']), channel, recipient: channel === 'sms' ? maskPhone(p.contact_number ?? '09170000000')! : channel === 'email' ? maskEmail(p.email ?? `patient${i}@gmail.com`)! : maskName(p.first_name, p.last_name), subject: channel === 'sms' ? null : 'HealthUP notification', status: status as 'sent' | 'failed', error: status === 'failed' ? 'SMS gateway timeout' : null, sent_at: iso(daysFromNow(-recentDays(60), int(7, 20))) }
})

export interface MockAudit { id: number; action: string; module: string; description: string; subject_type: string | null; subject_id: number | null; user_id: number | null; ip_address: string; user_agent: string; old_values: Record<string, unknown> | null; new_values: Record<string, unknown> | null; created_at: string }
const UA = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) Chrome/141.0'
export const auditLogs: MockAudit[] = [
  ['login', 'auth', 'Signed in', null, null, 50],
  ['created', 'users', 'Created User #5', { }, { position: 'Nurse II', status: 'active', password: '[REDACTED]' }, 48],
  ['updated', 'settings', 'Updated security settings', { max_login_attempts: 3 }, { max_login_attempts: 5 }, 30],
  ['verified', 'patients', 'Verified registration of HUP-2026-000150', { registration_status: 'pending' }, { registration_status: 'verified' }, 26],
  ['viewed', 'patients', 'Viewed full profile of HUP-2026-000150', null, null, 25],
  ['exported', 'reports', 'Exported Appointments Report (xlsx)', null, { format: 'xlsx' }, 20],
  ['login_failed', 'auth', 'Failed login attempt', null, null, 14],
  ['updated', 'services', 'Updated HealthcareService #4', { is_available: true }, { is_available: false }, 12],
  ['permissions_changed', 'roles', 'Updated permissions of role "staff"', { permissions: [] }, { permissions: ['documents.view'] }, 6],
  ['login', 'auth', 'Signed in', null, null, 2],
].map(([action, module, description, old, nw, hours], i) => ({ id: i + 1, action: action as string, module: module as string, description: description as string, subject_type: null, subject_id: null, user_id: action === 'login_failed' ? 5 : 1, ip_address: '192.168.1.5', user_agent: UA, old_values: old as Record<string, unknown> | null, new_values: nw as Record<string, unknown> | null, created_at: iso(new Date(Date.now() - (hours as number) * 3600_000)) }))

export const loginActivities = Array.from({ length: 60 }, (_, i) => {
  const s = pick(staff)
  const status = i % 9 === 0 ? 'failed' : pick(['success', 'success', 'logout'] as const)
  return { id: i + 1, user_id: i % 27 === 0 ? null : s.id, email_attempted: i % 27 === 0 ? 'admin@bongabong.gov.ph' : s.email, ip_address: `192.168.1.${int(10, 60)}`, user_agent: UA, status: status as 'success' | 'failed' | 'logout', failure_reason: status === 'failed' ? 'invalid_credentials' : null, created_at: iso(new Date(Date.now() - int(1, 24 * 30) * 3600_000)) }
})

export const settings: Record<string, { key: string; value: unknown; type: string; description: string | null }[]> = {
  general: [
    { key: 'mho_name', value: 'Municipal Health Office of Bongabong', type: 'string', description: 'Office name' },
    { key: 'mho_address', value: 'Municipal Compound, Poblacion, Bongabong, Oriental Mindoro', type: 'string', description: 'Office address' },
    { key: 'mho_contact', value: '(043) 000-0000', type: 'string', description: 'Office contact number' },
    { key: 'mho_email', value: 'mho.bongabong@example.gov.ph', type: 'string', description: 'Office email' },
    { key: 'logo_path', value: null, type: 'image', description: 'Logo' },
    { key: 'office_hours', value: { days: ['mon', 'tue', 'wed', 'thu', 'fri'], open: '08:00', close: '17:00' }, type: 'json', description: 'Regular office hours' },
  ],
  security: [
    { key: 'session_timeout_minutes', value: 120, type: 'integer', description: null }, { key: 'max_login_attempts', value: 5, type: 'integer', description: null },
    { key: 'lockout_minutes', value: 15, type: 'integer', description: null }, { key: 'password_min_length', value: 8, type: 'integer', description: null },
    { key: 'password_require_mixed_case', value: true, type: 'boolean', description: null }, { key: 'password_require_numbers', value: true, type: 'boolean', description: null },
    { key: 'password_require_symbols', value: false, type: 'boolean', description: null },
  ],
  appointments: [{ key: 'lead_time_days', value: 1, type: 'integer', description: null }, { key: 'cancellation_window_hours', value: 24, type: 'integer', description: null }],
  maintenance: [{ key: 'maintenance_mode', value: false, type: 'boolean', description: null }, { key: 'maintenance_message', value: 'HealthUP is under scheduled maintenance. Please try again later.', type: 'string', description: null }],
}

export const backups = [
  { id: 2, file_name: 'healthup-backups-2026-11-07-01-00-03.zip', disk: 'local', size_bytes: 1_845_221, type: 'scheduled' as const, status: 'success' as const, error: null as string | null, created_by: 'Scheduler', created_at: iso(daysFromNow(-1, 1)), completed_at: iso(daysFromNow(-1, 1)) },
  { id: 1, file_name: 'healthup-backups-2026-11-06-01-00-02.zip', disk: 'local', size_bytes: 1_812_004, type: 'scheduled' as const, status: 'success' as const, error: null as string | null, created_by: 'Scheduler', created_at: iso(daysFromNow(-2, 1)), completed_at: iso(daysFromNow(-2, 1)) },
]

export const ALL_PERMISSION_GROUPS = Object.entries(PERMISSION_CATALOG).map(([module, actions]) => ({
  module, label: module.replace(/_/g, ' ').replace(/\b\w/g, (c) => c.toUpperCase()),
  permissions: Object.entries(actions).map(([action, description]) => ({ name: `${module}.${action}`, action, description })),
}))
