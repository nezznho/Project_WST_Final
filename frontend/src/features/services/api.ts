import { adminApi } from '@/lib/api'
import type { ApiResource, Paginated } from '@/types/api'
import type { HealthcareService, Requirement, ServicePayload } from './types'

type RequirementPayload = { name: string; description?: string | null; is_mandatory: boolean }

export const servicesApi = {
  list: (params: Record<string, unknown>) => adminApi.list<HealthcareService>('/services', params),
  get: (id: number) => adminApi.get<HealthcareService>(`/services/${id}`),
  create: (body: ServicePayload) => adminApi.post<ApiResource<HealthcareService>>('/services', body).then((r) => r.data),
  update: (id: number, body: ServicePayload) => adminApi.put<ApiResource<HealthcareService>>(`/services/${id}`, body).then((r) => r.data),
  setAvailability: (id: number, is_available: boolean) =>
    adminApi.patch<ApiResource<HealthcareService>>(`/services/${id}/availability`, { is_available }).then((r) => r.data),

  addRequirement: (serviceId: number, body: RequirementPayload) =>
    adminApi.post<ApiResource<Requirement>>(`/services/${serviceId}/requirements`, body).then((r) => r.data),
  updateRequirement: (serviceId: number, id: number, body: RequirementPayload) =>
    adminApi.put<ApiResource<Requirement>>(`/services/${serviceId}/requirements/${id}`, body).then((r) => r.data),
  removeRequirement: (serviceId: number, id: number) => adminApi.delete(`/services/${serviceId}/requirements/${id}`),
  reorderRequirements: (serviceId: number, ids: number[]) =>
    adminApi.put<Pick<Paginated<Requirement>, 'data'>>(`/services/${serviceId}/requirements/reorder`, { ids }).then((r) => r.data),
}
