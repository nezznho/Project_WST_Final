import { adminApi } from '@/lib/api'
import type { AccountStatus } from '@/features/auth/types'
import type { ApiResource } from '@/types/api'
import type { Staff, StaffPayload } from './types'

export const staffApi = {
  list: (params: Record<string, unknown>) => adminApi.list<Staff>('/staff', params),
  get: (id: number) => adminApi.get<Staff>(`/staff/${id}`),
  create: (body: StaffPayload) =>
    adminApi.post<ApiResource<Staff> & { meta: { temporary_password: string | null } }>('/staff', body),
  update: (id: number, body: Partial<StaffPayload>) => adminApi.put<ApiResource<Staff>>(`/staff/${id}`, body).then((r) => r.data),
  setStatus: (id: number, status: AccountStatus, reason?: string) =>
    adminApi.patch<ApiResource<Staff>>(`/staff/${id}/status`, { status, reason }).then((r) => r.data),
  resetPassword: (id: number, sendEmail: boolean) =>
    adminApi.post<{ message: string; temporary_password: string }>(`/staff/${id}/reset-password`, { send_email: sendEmail }),
  setPermissions: (id: number, permissions: string[]) =>
    adminApi.put<ApiResource<Staff>>(`/staff/${id}/permissions`, { permissions }).then((r) => r.data),
}
