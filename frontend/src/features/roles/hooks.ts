import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { departmentsApi, rolesApi } from './api'
import type { DepartmentPayload } from './types'

export const roleKeys = {
  roles: ['roles'] as const,
  permissions: ['permissions'] as const,
  departments: (activeOnly = false) => ['departments', { activeOnly }] as const,
}

export const useRoles = () => useQuery({ queryKey: roleKeys.roles, queryFn: rolesApi.list })

/** The permission catalog rarely changes, so cache it for the whole session. */
export const usePermissionCatalog = () => useQuery({ queryKey: roleKeys.permissions, queryFn: rolesApi.permissions, staleTime: Infinity })

/** Departments are used by many filters and forms. */
export const useDepartments = (activeOnly = false) =>
  useQuery({ queryKey: roleKeys.departments(activeOnly), queryFn: () => departmentsApi.list(activeOnly), staleTime: 5 * 60_000 })

export function useRoleMutations() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: roleKeys.roles })

  return {
    create: useMutation({ mutationFn: rolesApi.create, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, ...body }: { id: number; name?: string; description?: string | null }) => rolesApi.update(id, body), onSuccess: refresh }),
    remove: useMutation({ mutationFn: rolesApi.remove, onSuccess: refresh }),
    syncPermissions: useMutation({ mutationFn: ({ id, permissions }: { id: number; permissions: string[] }) => rolesApi.syncPermissions(id, permissions), onSuccess: refresh }),
  }
}

export function useDepartmentMutations() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: ['departments'] })

  return {
    create: useMutation({ mutationFn: departmentsApi.create, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, ...body }: DepartmentPayload & { id: number }) => departmentsApi.update(id, body), onSuccess: refresh }),
  }
}
