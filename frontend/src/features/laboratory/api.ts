import { adminApi } from '@/lib/api'
import type { LabRequest, LabStats } from './types'

export const laboratoryApi = {
  list: (params: Record<string, unknown>) => adminApi.list<LabRequest>('/laboratory-requests', params),
  stats: (params: { from?: string; to?: string }) => adminApi.get<LabStats>('/laboratory-requests/stats', params),
}
