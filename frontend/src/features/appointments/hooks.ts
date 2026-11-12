import { keepPreviousData, useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import { appointmentsApi } from './api'

export const appointmentKeys = {
  all: ['appointments'] as const,
  list: (p: Record<string, unknown>) => ['appointments', 'list', p] as const,
  detail: (id: number) => ['appointments', 'detail', id] as const,
  calendar: (month: string, serviceId?: string) => ['appointments', 'calendar', month, serviceId] as const,
}

export const useAppointments = (params: Record<string, unknown>) =>
  useQuery({ queryKey: appointmentKeys.list(params), queryFn: () => appointmentsApi.list(params), placeholderData: keepPreviousData })

export const useAppointment = (id: number | null) =>
  useQuery({ queryKey: appointmentKeys.detail(id ?? 0), queryFn: () => appointmentsApi.get(id!), enabled: !!id })

export const useAppointmentCalendar = (month: string, serviceId?: string) =>
  useQuery({ queryKey: appointmentKeys.calendar(month, serviceId), queryFn: () => appointmentsApi.calendar(month, serviceId), placeholderData: keepPreviousData })

export function useCancelAppointment() {
  const qc = useQueryClient()
  return useMutation({
    mutationFn: ({ id, reason }: { id: number; reason: string }) => appointmentsApi.cancel(id, reason),
    onSuccess: () => {
      qc.invalidateQueries({ queryKey: appointmentKeys.all })
      qc.invalidateQueries({ queryKey: ['dashboard'] })
    },
  })
}
