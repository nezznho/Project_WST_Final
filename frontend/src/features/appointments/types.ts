export type AppointmentStatus = 'pending' | 'approved' | 'rescheduled' | 'completed' | 'cancelled' | 'no_show'

/** Mirrors App\Http\Resources\Admin\AppointmentResource */
export interface Appointment {
  id: number
  reference_no: string
  patient: { id: number; patient_code: string; masked_name: string }
  service: { id: number; name: string; category: string; department: string | null }
  assigned_staff: { id: number; name: string } | null
  scheduled_date: string
  scheduled_time: string | null
  status: AppointmentStatus
  source: 'online' | 'walk_in'
  remarks?: string | null
  cancellation_reason: string | null
  cancelled_at: string | null
  cancelled_by?: string | null
  created_at: string
}

export interface CalendarDay {
  date: string
  total: number
  booked: number
  by_status: Partial<Record<AppointmentStatus, number>>
  capacity: number
  utilization: number | null
}

export interface AppointmentCalendar {
  month: string
  days: CalendarDay[]
}

export const APPOINTMENT_STATUSES: AppointmentStatus[] = ['pending', 'approved', 'rescheduled', 'completed', 'cancelled', 'no_show']
