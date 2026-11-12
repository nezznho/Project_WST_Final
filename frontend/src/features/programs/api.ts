import { adminApi } from '@/lib/api'
import type { Paginated } from '@/types/api'
import type { ProgramAggregates, ProgramRecordRow, ProgramStats, ProgramSummary } from './types'

/** Confidential programs return { confidential: true, aggregates } instead of rows. */
export type ProgramRecordsResponse =
  | ({ confidential: false } & Paginated<ProgramRecordRow>)
  | { confidential: true; message: string; data: []; aggregates: ProgramAggregates }

export const programsApi = {
  summary: () => adminApi.get<ProgramSummary[]>('/programs/summary'),
  records: (program: string, params: Record<string, unknown>) => adminApi.raw<ProgramRecordsResponse>(`/programs/${program}/records`, params),
  stats: (program: string) => adminApi.get<ProgramStats>(`/programs/${program}/stats`),
}
