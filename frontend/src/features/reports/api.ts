import { adminApi, ADMIN_PREFIX, cleanParams } from '@/lib/api'
import { downloadFile } from '@/lib/download'
import type { ExportFormat, Report, ReportType } from './types'

export interface ReportFilters {
  from?: string
  to?: string
  department?: string
}

export const reportsApi = {
  types: () => adminApi.get<ReportType[]>('/reports'),
  get: (type: string, filters: ReportFilters) => adminApi.get<Report>(`/reports/${type}`, { ...filters }),
  /** The server builds the file and writes an "exported" entry to the audit trail. */
  export: (type: string, format: ExportFormat, filters: ReportFilters) =>
    downloadFile(`${ADMIN_PREFIX}/reports/${type}/export`, cleanParams({ ...filters, format }), `healthup-${type}.${format}`),
}
