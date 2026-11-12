import { adminApi } from '@/lib/api'
import type { ApiResource } from '@/types/api'
import type { Appointment, AppointmentCalendar } from './types'

export const appointmentsApi = {
  list: (params: Record<string, unknown>) => adminApi.list<Appointment>('/appointments', params),
  get: (id: number) => adminApi.get<Appointment>(`/appointments/${id}`),
  calendar: (month: string, serviceId?: string) => adminApi.get<AppointmentCalendar>('/appointments/calendar', { month, healthcare_service_id: serviceId }),
  cancel: (id: number, reason: string) => adminApi.patch<ApiResource<Appointment>>(`/appointments/${id}/cancel`, { reason }).then((r) => r.data),
}
