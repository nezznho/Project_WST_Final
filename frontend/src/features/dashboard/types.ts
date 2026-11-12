/** Mirrors App\Services\Admin\DashboardService */
export interface DashboardSummary {
  registered_patients: number
  new_patients_this_month: number
  active_staff: number
  consultations_today: number
  pending_document_applications: number
  completed_services_this_month: number
  appointments_today: number
  attention: {
    pending_verifications: number
    overdue_document_applications: number
    unresolved_complaints: number
    overdue_lab_requests: number
  }
}

export interface DashboardCharts {
  appointments_per_day: { date: string; total: number; completed: number; cancelled: number }[]
  services_by_department: { department: string; code: string; total: number }[]
  documents_by_status: { status: string; total: number }[]
  registrations_per_month: { month: string; label: string; total: number }[]
  top_services: { service: string; total: number }[]
}

/** Mirrors App\Http\Resources\Admin\AuditLogResource */
export interface AuditLogEntry {
  id: number
  action: string
  module: string
  description: string | null
  subject_type: string | null
  subject_id: number | null
  user: { id: number; name: string } | null
  ip_address: string | null
  user_agent?: string | null
  old_values?: Record<string, unknown> | null
  new_values?: Record<string, unknown> | null
  has_changes: boolean
  created_at: string
}
