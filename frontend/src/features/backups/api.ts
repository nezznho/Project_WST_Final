import { adminApi } from '@/lib/api'
import { downloadFile } from '@/lib/download'
import type { ApiResource } from '@/types/api'
import type { Backup } from './types'

/** Every write needs the admin's current password (re-confirmation). */
export const backupsApi = {
  list: (params: Record<string, unknown>) => adminApi.list<Backup>('/backups', params),
  create: (password: string) => adminApi.post<ApiResource<Backup> & { message: string }>('/backups', { password }),
  remove: (id: number, password: string) => adminApi.delete(`/backups/${id}`, { password }),
  /** 1) get a signed 5-minute URL, 2) download it with the session cookie */
  download: async (id: number, password: string) => {
    const { data } = await adminApi.post<ApiResource<{ url: string; expires_in_seconds: number }>>(`/backups/${id}/download-link`, { password })
    await downloadFile(data.url, undefined, `healthup-backup-${id}.zip`)
  },
}
