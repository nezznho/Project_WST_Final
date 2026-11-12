import { adminApi } from '@/lib/api'
import type { ConsultationRow, ConsultationStats } from './types'

export const consultationsApi = {
  list: (params: Record<string, unknown>) => adminApi.list<ConsultationRow>('/consultations', params),
  stats: (params: { from?: string; to?: string }) => adminApi.get<ConsultationStats>('/consultations/stats', params),
}
