import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { laboratoryApi } from './api'

export const useLabRequests = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['laboratory', 'list', params], queryFn: () => laboratoryApi.list(params), placeholderData: keepPreviousData })

export const useLabStats = (from?: string, to?: string) =>
  useQuery({ queryKey: ['laboratory', 'stats', from, to], queryFn: () => laboratoryApi.stats({ from, to }), placeholderData: keepPreviousData })
