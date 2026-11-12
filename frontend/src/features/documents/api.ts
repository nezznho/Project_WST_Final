import { adminApi } from '@/lib/api'
import type { DocumentApplication, DocumentApplicationDetail, DocumentStats } from './types'

export const documentsApi = {
  list: (params: Record<string, unknown>) => adminApi.list<DocumentApplication>('/document-applications', params),
  get: (id: number) => adminApi.get<DocumentApplicationDetail>(`/document-applications/${id}`),
  stats: () => adminApi.get<DocumentStats>('/document-applications/stats'),
}
