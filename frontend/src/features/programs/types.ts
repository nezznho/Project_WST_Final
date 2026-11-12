export type ProgramKey = 'rabies' | 'tb' | 'immunization' | 'maternal' | 'family_planning' | 'child_health' | 'nutrition' | 'dental' | 'rti_sti_hiv'

/** One card on the programs overview (ProgramController::summary) */
export interface ProgramSummary {
  program: ProgramKey
  label: string
  is_confidential: boolean
  total: number
  active: number
  new_this_month: number
  follow_ups_this_week: number
  missed_follow_ups: number
}

export interface ProgramRecordRow {
  id: number
  patient_code: string | null
  masked_name: string | null
  barangay: string | null
  status: 'active' | 'completed' | 'defaulted' | 'transferred'
  enrolled_at: string
  next_follow_up: string | null
  follow_up_state: 'missed' | 'due' | 'scheduled' | null
}

export interface ProgramAggregates {
  total: number
  by_status: Record<string, number>
  missed_follow_ups: number
  enrollments_by_month: { month: string; label: string; total: number }[]
}

export interface ProgramStats extends ProgramAggregates {
  program: ProgramKey
  label: string
  is_confidential: boolean
  by_barangay?: { barangay: string; total: number }[]
}
