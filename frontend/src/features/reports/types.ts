/** Every report has the same shape (see App\Services\Admin\ReportService). */
export interface Report {
  type: string
  title: string
  description: string
  period: { from: string; to: string }
  department_id: number | null
  generated_at: string
  summary: { label: string; value: number | string }[]
  chart: { type: 'bar' | 'line'; x: string; series: { key: string; label: string }[]; data: Record<string, string | number | null>[] }
  columns: { key: string; label: string }[]
  rows: Record<string, string | number | null>[]
}

export interface ReportType {
  type: string
  label: string
}

export type ExportFormat = 'pdf' | 'xlsx' | 'csv'
