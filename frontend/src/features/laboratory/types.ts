export type LabStage = 'requested' | 'sample_collected' | 'processing' | 'result_encoded' | 'validated' | 'released'

export const LAB_STAGES: { value: LabStage; label: string }[] = [
  { value: 'requested', label: 'Requested' },
  { value: 'sample_collected', label: 'Sample collected' },
  { value: 'processing', label: 'Processing' },
  { value: 'result_encoded', label: 'Result encoded' },
  { value: 'validated', label: 'Validated' },
  { value: 'released', label: 'Released' },
]

/** Mirrors LaboratoryController::present(): never includes result values. */
export interface LabRequest {
  id: number
  reference_no: string
  test_type: string
  status: LabStage
  patient_code: string | null
  requested_by: string | null
  stages: Record<LabStage, string | null>
  turnaround_hours: number | null
  age_hours: number | null
  is_overdue: boolean
  requested_at: string
}

export interface LabStats {
  target_hours: number
  total: number
  by_status: Record<LabStage, number>
  average_turnaround_hours: number | null
  overdue: number
  by_test_type: { test_type: string; total: number; released: number; average_turnaround_hours: number | null }[]
}
