import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { reportsApi, type ReportFilters } from './api'
import type { ExportFormat } from './types'

export const useReportTypes = () => useQuery({ queryKey: ['reports', 'types'], queryFn: reportsApi.types, staleTime: Infinity })

export const useReport = (type: string, filters: ReportFilters) =>
  useQuery({ queryKey: ['reports', type, filters], queryFn: () => reportsApi.get(type, filters), placeholderData: keepPreviousData, enabled: !!type })

export const useExportReport = () =>
  useMutation({ mutationFn: ({ type, format, filters }: { type: string; format: ExportFormat; filters: ReportFilters }) => reportsApi.export(type, format, filters) })
