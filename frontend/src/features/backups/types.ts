export interface Backup {
  id: number
  file_name: string | null
  disk: string
  size_bytes: number | null
  type: 'manual' | 'scheduled'
  status: 'running' | 'success' | 'failed'
  error: string | null
  created_by: string | null
  created_at: string
  completed_at: string | null
}
