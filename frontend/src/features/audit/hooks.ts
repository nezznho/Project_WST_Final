import { keepPreviousData, useMutation, useQuery } from '@tanstack/react-query'
import { auditApi } from './api'

export const useAuditLogs = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['audit', 'list', params], queryFn: () => auditApi.list(params), placeholderData: keepPreviousData })

export const useAuditLog = (id: number | null) => useQuery({ queryKey: ['audit', 'detail', id], queryFn: () => auditApi.get(id!), enabled: !!id })

export const useAuditFilters = () => useQuery({ queryKey: ['audit', 'filters'], queryFn: auditApi.filters, staleTime: 5 * 60_000 })

export const useLoginActivities = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['audit', 'logins', params], queryFn: () => auditApi.loginActivities(params), placeholderData: keepPreviousData })

export const useExportAudit = () => useMutation({ mutationFn: auditApi.export })
