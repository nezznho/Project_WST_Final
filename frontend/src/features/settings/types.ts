export interface SettingItem {
  key: string
  value: unknown
  type: 'string' | 'integer' | 'boolean' | 'json' | 'image'
  description: string | null
}

export type SettingsGroups = Record<'general' | 'security' | 'appointments' | 'maintenance', SettingItem[]>

export interface SettingsResponse {
  data: SettingsGroups
  meta: { logo_url: string | null }
}
