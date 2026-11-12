import { adminApi } from '@/lib/api'
import type { ApiResource } from '@/types/api'
import type { Announcement, AnnouncementPayload, NotificationLog, NotificationTemplate } from './types'

export const notificationsApi = {
  announcements: (params: Record<string, unknown>) => adminApi.list<Announcement>('/announcements', params),
  createAnnouncement: (body: AnnouncementPayload) => adminApi.post<ApiResource<Announcement>>('/announcements', body).then((r) => r.data),
  updateAnnouncement: (id: number, body: AnnouncementPayload) => adminApi.put<ApiResource<Announcement>>(`/announcements/${id}`, body).then((r) => r.data),
  deleteAnnouncement: (id: number) => adminApi.delete(`/announcements/${id}`),
  publishAnnouncement: (id: number, is_published: boolean) =>
    adminApi.patch<ApiResource<Announcement>>(`/announcements/${id}/publish`, { is_published }).then((r) => r.data),

  templates: () => adminApi.raw<{ data: NotificationTemplate[]; meta: { placeholders: string[] } }>('/notification-templates'),
  updateTemplate: (id: number, body: { subject?: string | null; body: string; is_active: boolean }) =>
    adminApi.put<ApiResource<NotificationTemplate>>(`/notification-templates/${id}`, body).then((r) => r.data),

  logs: (params: Record<string, unknown>) => adminApi.list<NotificationLog>('/notifications/logs', params),
}
