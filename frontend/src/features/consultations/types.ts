/** Mirrors ConsultationController::index(): no complaint, diagnosis or notes. */
export interface ConsultationRow {
  id: number
  consultation_date: string
  department: string | null
  attending_staff: string | null
  patient_code: string | null // null when confidential
  is_confidential: boolean
  label: string | null
  source: 'appointment' | 'walk_in'
  status: 'ongoing' | 'completed' | 'referred'
}

export interface ConsultationStats {
  from: string
  to: string
  total: number
  confidential: number
  by_status: Record<string, number>
  per_department: { department: string; total: number }[]
  per_day: { date: string; total: number }[]
}
