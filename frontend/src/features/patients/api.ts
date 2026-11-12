import { adminApi } from '@/lib/api'
import type { ApiResource } from '@/types/api'
import type { PatientListItem, PatientProfile, PatientUpdatePayload } from './types'

export const patientsApi = {
  list: (params: Record<string, unknown>) => adminApi.list<PatientListItem>('/patients', params),
  /** Full profile: the server writes a "viewed" entry to the audit trail. */
  get: (id: number) => adminApi.get<PatientProfile>(`/patients/${id}`),
  update: (id: number, body: PatientUpdatePayload) => adminApi.put<ApiResource<PatientProfile>>(`/patients/${id}`, body).then((r) => r.data),
  verify: (id: number, status: 'verified' | 'rejected', remarks?: string) =>
    adminApi.patch<ApiResource<PatientListItem>>(`/patients/${id}/verification`, { status, remarks }).then((r) => r.data),
  setAccountStatus: (id: number, status: string) => adminApi.patch(`/patients/${id}/account-status`, { status }),
  barangays: () => adminApi.get<string[]>('/patients/barangays'),
}
