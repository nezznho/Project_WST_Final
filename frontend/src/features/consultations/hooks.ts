import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { consultationsApi } from './api'

export const useConsultations = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['consultations', 'list', params], queryFn: () => consultationsApi.list(params), placeholderData: keepPreviousData })

export const useConsultationStats = (from?: string, to?: string) =>
  useQuery({ queryKey: ['consultations', 'stats', from, to], queryFn: () => consultationsApi.stats({ from, to }), placeholderData: keepPreviousData })
