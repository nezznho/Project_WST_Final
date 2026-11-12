import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { programsApi } from './api'

export const useProgramSummary = () => useQuery({ queryKey: ['programs', 'summary'], queryFn: programsApi.summary })

export const useProgramRecords = (program: string, params: Record<string, unknown>) =>
  useQuery({ queryKey: ['programs', program, 'records', params], queryFn: () => programsApi.records(program, params), placeholderData: keepPreviousData })

export const useProgramStats = (program: string) =>
  useQuery({ queryKey: ['programs', program, 'stats'], queryFn: () => programsApi.stats(program) })
