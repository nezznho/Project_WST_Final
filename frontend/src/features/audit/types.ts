export type { AuditLogEntry } from '@/features/dashboard/types'

export interface LoginActivity {
  id: number
  user: { id: number; name: string } | null
  email_attempted: string | null
  ip_address: string | null
  user_agent: string | null
  status: 'success' | 'failed' | 'logout'
  failure_reason: string | null
  created_at: string
}
