export type DocumentType =
  | 'medical_certificate' | 'sanitary_permit' | 'health_certificate' | 'medico_legal'
  | 'death_certificate_related' | 'exhumation' | 'cadaver_transfer' | 'other'

export type DocumentStatus = 'pending' | 'processing' | 'for_approval' | 'approved' | 'rejected' | 'released'

export const DOCUMENT_TYPES: { value: DocumentType; label: string }[] = [
  { value: 'medical_certificate', label: 'Medical Certificate' },
  { value: 'health_certificate', label: 'Health Certificate' },
  { value: 'sanitary_permit', label: 'Sanitary Permit' },
  { value: 'medico_legal', label: 'Medico-Legal' },
  { value: 'death_certificate_related', label: 'Death Certificate (MHO part)' },
  { value: 'exhumation', label: 'Exhumation (MHO part)' },
  { value: 'cadaver_transfer', label: 'Cadaver Transfer (MHO part)' },
  { value: 'other', label: 'Other' },
]

export const DOCUMENT_STATUSES: DocumentStatus[] = ['pending', 'processing', 'for_approval', 'approved', 'rejected', 'released']

export interface DocumentApplication {
  id: number
  reference_no: string
  applicant_name: string // masked in lists
  document_type: DocumentType
  document_label: string
  status: DocumentStatus
  submitted_at: string
  released_at: string | null
  due_at: string | null
  is_overdue: boolean
}

export interface DocumentApplicationDetail extends DocumentApplication {
  patient_code: string | null
  service: { id: number; name: string; department: string | null; processing_days: number | null } | null
  processed_by: string | null
  approved_by: string | null
  remarks: string | null
  timeline: { status: string; remarks: string | null; changed_by: string | null; at: string }[]
  files: { id: number; requirement: string | null; original_name: string | null; uploaded_at: string | null }[]
  is_medico_legal: boolean
}

export interface DocumentStats {
  total: number
  by_status: Record<DocumentStatus, number>
  overdue: number
  per_type: { document_type: DocumentType; label: string; total: number; open: number; overdue: number; processing_days_target: number | null; average_processing_days: number | null }[]
}
