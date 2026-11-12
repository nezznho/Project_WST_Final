import { adminApi, ADMIN_PREFIX, cleanParams } from '@/lib/api'
import { downloadFile } from '@/lib/download'
import type { AuditLogEntry, LoginActivity } from './types'

/** Read-only: the API has no endpoints to edit or delete audit logs. */
export const auditApi = {
  list: (params: Record<string, unknown>) => adminApi.list<AuditLogEntry>('/audit-logs', params),
  get: (id: number) => adminApi.get<AuditLogEntry>(`/audit-logs/${id}`),
  filters: () => adminApi.get<{ actions: string[]; modules: string[] }>('/audit-logs/filters'),
  loginActivities: (params: Record<string, unknown>) => adminApi.list<LoginActivity>('/login-activities', params),
  export: (params: Record<string, unknown>) => downloadFile(`${ADMIN_PREFIX}/audit-logs/export`, cleanParams(params), 'healthup-audit-trail.csv'),
}
