import { adminApi } from '@/lib/api'
import type { SettingsResponse } from './types'

export const settingsApi = {
  get: () => adminApi.raw<SettingsResponse>('/settings'),
  update: (group: string, values: Record<string, unknown>) => adminApi.put<SettingsResponse>(`/settings/${group}`, values),
  uploadLogo: (file: File) => {
    const form = new FormData()
    form.append('logo', file)
    return adminApi.post<SettingsResponse>('/settings/logo', form)
  },
}
