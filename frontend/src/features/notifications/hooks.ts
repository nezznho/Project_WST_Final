import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { notificationsApi } from './api'
import type { AnnouncementPayload } from './types'

export const useAnnouncements = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['announcements', params], queryFn: () => notificationsApi.announcements(params), placeholderData: keepPreviousData })

export const useTemplates = () => useQuery({ queryKey: ['notification-templates'], queryFn: notificationsApi.templates })

export const useNotificationLogs = (params: Record<string, unknown>) =>
  useQuery({ queryKey: ['notification-logs', params], queryFn: () => notificationsApi.logs(params), placeholderData: keepPreviousData })

export function useAnnouncementMutations() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['announcements'] })
  return {
    create: useMutation({ mutationFn: notificationsApi.createAnnouncement, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, ...b }: AnnouncementPayload & { id: number }) => notificationsApi.updateAnnouncement(id, b), onSuccess: refresh }),
    remove: useMutation({ mutationFn: notificationsApi.deleteAnnouncement, onSuccess: refresh }),
    publish: useMutation({ mutationFn: ({ id, value }: { id: number; value: boolean }) => notificationsApi.publishAnnouncement(id, value), onSuccess: refresh }),
  }
}

export function useUpdateTemplate() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, ...b }: { id: number; subject?: string | null; body: string; is_active: boolean }) => notificationsApi.updateTemplate(id, b),
    onSuccess: () => qc.invalidateQueries({ queryKey: ['notification-templates'] }),
  })
}
