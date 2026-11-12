import { keepPreviousData, useQuery } from '@tanstack/react-query'
import { documentsApi } from './api'

export const useDocuments = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['documents', 'list', params], queryFn: () => documentsApi.list(params), placeholderData: keepPreviousData })

export const useDocument = (id: number | null) =>
  useQuery({ queryKey: ['documents', 'detail', id], queryFn: () => documentsApi.get(id!), enabled: !!id })

export const useDocumentStats = () => useQuery({ queryKey: ['documents', 'stats'], queryFn: documentsApi.stats })
