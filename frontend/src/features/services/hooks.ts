import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { servicesApi } from './api'
import type { ServicePayload } from './types'

export const serviceKeys = {
  all: ['services'] as const,
  list: (params: Record<string, unknown>) => ['services', 'list', params] as const,
  detail: (id: number) => ['services', 'detail', id] as const,
}

export const useServices = (params: Record<string, unknown> = { per_page: 100 }) =>
  useQuery({ queryKey: serviceKeys.list(params), queryFn: () => servicesApi.list(params), placeholderData: keepPreviousData })

/** All services in one list (for filter dropdowns). */
export const useServiceOptions = () => {
  const q = useServices({ per_page: 100, sort: 'name', direction: 'asc' })
  return (q.data?.data ?? []).map((s) => ({ value: s.id, label: s.name }))
}

export const useService = (id: number | null) =>
  useQuery({ queryKey: serviceKeys.detail(id ?? 0), queryFn: () => servicesApi.get(id!), enabled: !!id })

export function useServiceMutations() {
  const qc = useQueryClient()
  const refresh = () => qc.invalidateQueries({ queryKey: serviceKeys.all })
  type ReqBody = { name: string; description?: string | null; is_mandatory: boolean }

  return {
    create: useMutation({ mutationFn: servicesApi.create, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, ...body }: ServicePayload & { id: number }) => servicesApi.update(id, body), onSuccess: refresh }),
    setAvailability: useMutation({ mutationFn: ({ id, value }: { id: number; value: boolean }) => servicesApi.setAvailability(id, value), onSuccess: refresh }),
    addRequirement: useMutation({ mutationFn: ({ serviceId, ...body }: ReqBody & { serviceId: number }) => servicesApi.addRequirement(serviceId, body), onSuccess: refresh }),
    updateRequirement: useMutation({ mutationFn: ({ serviceId, id, ...body }: ReqBody & { serviceId: number; id: number }) => servicesApi.updateRequirement(serviceId, id, body), onSuccess: refresh }),
    removeRequirement: useMutation({ mutationFn: ({ serviceId, id }: { serviceId: number; id: number }) => servicesApi.removeRequirement(serviceId, id), onSuccess: refresh }),
    reorder: useMutation({ mutationFn: ({ serviceId, ids }: { serviceId: number; ids: number[] }) => servicesApi.reorderRequirements(serviceId, ids), onSuccess: refresh }),
  }
}
