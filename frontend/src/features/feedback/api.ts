import { adminApi } from '@/lib/api'
import type { ApiResource } from '@/types/api'
import type { Feedback, FeedbackStats, FeedbackStatus } from './types'

export const feedbackApi = {
  list: (params: Record<string, unknown>) => adminApi.list<Feedback>('/feedback', params),
  get: (id: number) => adminApi.get<Feedback>(`/feedback/${id}`),
  update: (id: number, body: { status: FeedbackStatus; response?: string | null }) => adminApi.patch<ApiResource<Feedback>>(`/feedback/${id}`, body).then((r) => r.data),
  stats: () => adminApi.get<FeedbackStats>('/feedback/stats'),
}
