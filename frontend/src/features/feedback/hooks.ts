import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { feedbackApi } from './api'
import type { FeedbackStatus } from './types'

export const useFeedbackList = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['feedback', 'list', params], queryFn: () => feedbackApi.list(params), placeholderData: keepPreviousData })

export const useFeedback = (id: number | null) => useQuery({ queryKey: ['feedback', 'detail', id], queryFn: () => feedbackApi.get(id!), enabled: !!id })

export const useFeedbackStats = () => useQuery({ queryKey: ['feedback', 'stats'], queryFn: feedbackApi.stats })

export function useUpdateFeedback() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...body }: { id: number; status: FeedbackStatus; response?: string | null }) => feedbackApi.update(id, body),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: ['feedback'] })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
