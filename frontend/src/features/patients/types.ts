export type RegistrationStatus = 'pending' | 'verified' | 'rejected'

/** Masked list row: mirrors PatientListResource */
export interface PatientListItem {
  id: number
  patient_code: string
  masked_name: string
  sex: 'male' | 'female'
  age: number | null
  barangay: string
  masked_contact: string | null
  registration_status: RegistrationStatus
  has_account: boolean
  registered_at: string
}

/** Full profile: mirrors PatientResource (no clinical content) */
export interface PatientProfile {
  id: number
  patient_code: string
  first_name: string
  middle_name: string | null
  last_name: string
  suffix: string | null
  full_name: string
  sex: 'male' | 'female'
  birthdate: string
  age: number | null
  civil_status: string | null
  contact_number: string | null
  email: string | null
  barangay: string
  purok_street: string | null
  philhealth_no: string | null
  registration_status: RegistrationStatus
  verification_remarks: string | null
  verified_at: string | null
  registered_by: string | null
  registered_at: string
  account: { id: number; username: string; email: string; status: 'active' | 'inactive' | 'suspended'; last_login_at: string | null; created_at: string } | null
  service_summary: ServiceSummary
}

export interface ServiceSummary {
  appointments: { total: number; completed: number; upcoming: number; last_date: string | null; recent: { id: number; reference_no: string; service: string | null; date: string; status: string }[] }
  consultations: { total: number; last_date: string | null; recent: { id: number; department: string | null; date: string; status: string }[] }
  laboratory_requests: { total: number; pending: number; last_date: string | null; recent: { id: number; reference_no: string; test_type: string; status: string; requested_at: string; released_at: string | null }[] }
  program_enrollments: { total: number; active: number; items: { id: number; program: string; label: string; status: string; enrolled_at: string; next_follow_up: string | null }[] }
  document_applications: { total: number; last_date: string | null; recent: { id: number; reference_no: string; document_type: string; label: string; status: string; submitted_at: string }[] }
  confidential_note: string
}

export interface PatientUpdatePayload {
  first_name: string
  middle_name?: string | null
  last_name: string
  suffix?: string | null
  sex: 'male' | 'female'
  birthdate: string
  civil_status?: string | null
  contact_number?: string | null
  email?: string | null
  barangay: string
  purok_street?: string | null
  philhealth_no?: string | null
}
