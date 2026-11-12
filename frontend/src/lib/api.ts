import type { FieldValues, Path, UseFormReturn } from 'react-hook-form'
import { toast } from 'sonner'
import type { ApiResource, Paginated } from '@/types/api'
import { getErrorMessage, http, isValidationError } from './http'

/** Typed shortcuts used by every feature's api.ts. Prefix: /api/v1/admin */
const ADMIN = '/api/v1/admin'

/** Drop empty filters so the query string stays clean. */
export function cleanParams(params: Record<string, unknown> = {}): Record<string, unknown> {
  return Object.fromEntries(Object.entries(params).filter(([, v]) => v !== undefined && v !== null && v !== ''))
}

export const adminApi = {
  async list<T>(path: string, params?: Record<string, unknown>): Promise<Paginated<T>> {
    const { data } = await http.get<Paginated<T>>(ADMIN + path, { params: cleanParams(params) })
    return data
  },
  async get<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    const { data } = await http.get<ApiResource<T>>(ADMIN + path, { params: cleanParams(params) })
    return data.data
  },
  /** For endpoints that return a body other than { data } */
  async raw<T>(path: string, params?: Record<string, unknown>): Promise<T> {
    const { data } = await http.get<T>(ADMIN + path, { params: cleanParams(params) })
    return data
  },
  async post<T>(path: string, body?: unknown): Promise<T> {
    const { data } = await http.post<T>(ADMIN + path, body)
    return data
  },
  async put<T>(path: string, body?: unknown): Promise<T> {
    const { data } = await http.put<T>(ADMIN + path, body)
    return data
  },
  async patch<T>(path: string, body?: unknown): Promise<T> {
    const { data } = await http.patch<T>(ADMIN + path, body)
    return data
  },
  async delete(path: string, body?: unknown): Promise<void> {
    await http.delete(ADMIN + path, { data: body })
  },
}

export const ADMIN_PREFIX = ADMIN

/**
 * Show Laravel 422 errors under the matching form fields; anything else becomes a toast.
 */
export function handleFormError<T extends FieldValues>(form: UseFormReturn<T>, error: unknown) {
  if (isValidationError(error)) {
    const errors = error.response!.data.errors ?? {}
    let placed = false
    for (const [field, messages] of Object.entries(errors)) {
      const name = field.split('.')[0] as Path<T>
      if (name in form.getValues()) {
        form.setError(name, { message: messages[0] })
        placed = true
      }
    }
    if (!placed) toast.error(getErrorMessage(error))
    else toast.error('Please check the highlighted fields.')
    return
  }
  toast.error(getErrorMessage(error))
}
