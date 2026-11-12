import { adminApi } from '@/lib/api'
import type { ApiResource } from '@/types/api'
import type { Department, DepartmentPayload, PermissionGroup, Role } from './types'

export const rolesApi = {
  list: () => adminApi.get<Role[]>('/roles'),
  create: (body: { name: string; description?: string; permissions?: string[] }) => adminApi.post<ApiResource<Role>>('/roles', body).then((r) => r.data),
  update: (id: number, body: { name?: string; description?: string | null }) => adminApi.put<ApiResource<Role>>(`/roles/${id}`, body).then((r) => r.data),
  remove: (id: number) => adminApi.delete(`/roles/${id}`),
  syncPermissions: (id: number, permissions: string[]) =>
    adminApi.put<ApiResource<Role>>(`/roles/${id}/permissions`, { permissions }).then((r) => r.data),
  permissions: () => adminApi.get<PermissionGroup[]>('/permissions'),
}

export const departmentsApi = {
  list: (activeOnly = false) => adminApi.get<Department[]>('/departments', { active: activeOnly ? 1 : undefined }),
  create: (body: DepartmentPayload) => adminApi.post<ApiResource<Department>>('/departments', body).then((r) => r.data),
  update: (id: number, body: DepartmentPayload) => adminApi.put<ApiResource<Department>>(`/departments/${id}`, body).then((r) => r.data),
}
