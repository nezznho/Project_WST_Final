import { adminApi } from '@/lib/api'
import type { Paginated } from '@/types/api'
import type { AuditLogEntry, DashboardCharts, DashboardSummary } from './types'

export const dashboardApi = {
  summary: () => adminApi.get<DashboardSummary>('/dashboard/summary'),
  charts: () => adminApi.get<DashboardCharts>('/dashboard/charts'),
  recentActivity: () => adminApi.raw<Pick<Paginated<AuditLogEntry>, 'data'>>('/dashboard/recent-activity').then((r) => r.data),
}
