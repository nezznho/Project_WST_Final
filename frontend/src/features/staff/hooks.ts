import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import type { AccountStatus } from '@/features/auth/types'
import { staffApi } from './api'
import type { StaffPayload } from './types'

export const staffKeys = {
  all: ['staff'] as const,
  list: (params: Record<string, unknown>) => ['staff', 'list', params] as const,
  detail: (id: number) => ['staff', 'detail', id] as const,
}

export const useStaffList = (params: Record<string, unknown>) =>
  useQuery({ queryKey: staffKeys.list(params), queryFn: () => staffApi.list(params), placeholderData: keepPreviousData })

export const useStaff = (id: number | null) =>
  useQuery({ queryKey: staffKeys.detail(id ?? 0), queryFn: () => staffApi.get(id!), enabled: !!id })

export function useStaffMutations() {
  const qc = useQueryClient()
  const refresh = () => {
    qc.invalidateQueries({ queryKey: staffKeys.all })
    qc.invalidateQueries({ queryKey: ['roles'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
  }

  return {
    create: useMutation({ mutationFn: staffApi.create, onSuccess: refresh }),
    update: useMutation({ mutationFn: ({ id, ...body }: Partial<StaffPayload> & { id: number }) => staffApi.update(id, body), onSuccess: refresh }),
    setStatus: useMutation({ mutationFn: ({ id, status, reason }: { id: number; status: AccountStatus; reason?: string }) => staffApi.setStatus(id, status, reason), onSuccess: refresh }),
    resetPassword: useMutation({ mutationFn: ({ id, sendEmail }: { id: number; sendEmail: boolean }) => staffApi.resetPassword(id, sendEmail), onSuccess: refresh }),
    setPermissions: useMutation({ mutationFn: ({ id, permissions }: { id: number; permissions: string[] }) => staffApi.setPermissions(id, permissions), onSuccess: refresh }),
  }
}
