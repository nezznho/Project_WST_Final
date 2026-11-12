import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { patientsApi } from './api'
import type { PatientUpdatePayload } from './types'

export const patientKeys = {
  all: ['patients'] as const,
  list: (params: Record<string, unknown>) => ['patients', 'list', params] as const,
  detail: (id: number) => ['patients', 'detail', id] as const,
  barangays: ['patients', 'barangays'] as const,
}

export const usePatients = (params: Record<string, unknown>) =>
  useQuery({ queryKey: patientKeys.list(params), queryFn: () => patientsApi.list(params), placeholderData: keepPreviousData })

/** staleTime 0 + no refetch on focus: each deliberate visit is one audited view. */
export const usePatient = (id: number) =>
  useQuery({ queryKey: patientKeys.detail(id), queryFn: () => patientsApi.get(id), staleTime: 0, gcTime: 0 })

export const useBarangays = () => useQuery({ queryKey: patientKeys.barangays, queryFn: patientsApi.barangays, staleTime: Infinity })

export function usePatientMutations() {
  const qc = useQueryClient()
  const refresh = () => {
    qc.invalidateQueries({ queryKey: ['patients', 'list'] })
    qc.invalidateQueries({ queryKey: ['dashboard'] })
  }

  return {
    update: useMutation({
      mutationFn: ({ id, ...body }: PatientUpdatePayload & { id: number }) => patientsApi.update(id, body),
      onSuccess: (profile) => { qc.setQueryData(patientKeys.detail(profile.id), profile); refresh() },
    }),
    verify: useMutation({
      mutationFn: ({ id, status, remarks }: { id: number; status: 'verified' | 'rejected'; remarks?: string }) => patientsApi.verify(id, status, remarks),
      onSuccess: refresh,
    }),
    setAccountStatus: useMutation({
      mutationFn: ({ id, status }: { id: number; status: string }) => patientsApi.setAccountStatus(id, status),
      onSuccess: (_d, v) => { qc.invalidateQueries({ queryKey: patientKeys.detail(v.id) }); refresh() },
    }),
  }
}
