export type ServiceCategory = 'consultation' | 'laboratory' | 'program' | 'document'
export type Weekday = 'mon' | 'tue' | 'wed' | 'thu' | 'fri' | 'sat' | 'sun'

export interface Requirement {
  id: number
  name: string
  description: string | null
  is_mandatory: boolean
  sort_order: number
}

/** Mirrors App\Http\Resources\Admin\ServiceResource */
export interface HealthcareService {
  id: number
  code: string
  name: string
  description: string | null
  category: ServiceCategory
  department: { id: number; code: string; name: string }
  is_available: boolean
  requires_appointment: boolean
  fee: number | null
  processing_days: number | null
  operating_days: Weekday[]
  slots_per_day: number | null
  requirements_count?: number
  requirements?: Requirement[]
  updated_at: string
}

export interface ServicePayload {
  department_id: number
  code: string
  name: string
  description?: string | null
  category: ServiceCategory
  is_available?: boolean
  requires_appointment: boolean
  fee?: number | null
  processing_days?: number | null
  operating_days: Weekday[]
  slots_per_day?: number | null
}

export const WEEKDAYS: { value: Weekday; label: string }[] = [
  { value: 'mon', label: 'Mon' }, { value: 'tue', label: 'Tue' }, { value: 'wed', label: 'Wed' }, { value: 'thu', label: 'Thu' },
  { value: 'fri', label: 'Fri' }, { value: 'sat', label: 'Sat' }, { value: 'sun', label: 'Sun' },
]

export const CATEGORIES: { value: ServiceCategory; label: string }[] = [
  { value: 'consultation', label: 'Consultation' },
  { value: 'laboratory', label: 'Laboratory' },
  { value: 'program', label: 'Program' },
  { value: 'document', label: 'Document' },
]
