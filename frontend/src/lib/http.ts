import axios, { AxiosError, type InternalAxiosRequestConfig } from 'axios'

/**
 * Shared Axios instance for the Laravel API (Sanctum SPA auth).
 *
 * - withCredentials: send the session cookie on every request
 * - withXSRFToken: copy the XSRF-TOKEN cookie into the X-XSRF-TOKEN header,
 *   also for cross-origin calls (localhost:5173 -> localhost:8000)
 */
export const http = axios.create({
  baseURL: import.meta.env.VITE_API_URL ?? '',
  withCredentials: true,
  withXSRFToken: true,
  headers: {
    Accept: 'application/json',
    'X-Requested-With': 'XMLHttpRequest',
  },
})

/** Events other parts of the app listen to (see App.tsx). */
export const AUTH_EVENTS = {
  unauthorized: 'healthup:unauthorized',
  passwordChangeRequired: 'healthup:password-change-required',
} as const

/** Ask Laravel for a fresh CSRF cookie. Must be called before POST /login. */
export function ensureCsrfCookie() {
  return http.get('/sanctum/csrf-cookie')
}

type RetriableConfig = InternalAxiosRequestConfig & { _csrfRetried?: boolean }

http.interceptors.response.use(
  (response) => response,
  async (error: AxiosError<{ code?: string }>) => {
    const status = error.response?.status
    const config = error.config as RetriableConfig | undefined

    // 419 = CSRF token mismatch / expired: refresh the cookie and retry once
    if (status === 419 && config && !config._csrfRetried) {
      config._csrfRetried = true
      await ensureCsrfCookie()
      return http(config)
    }

    // Session ended (logged out elsewhere, deactivated, expired)
    if (status === 401 && !config?.url?.endsWith('/login')) {
      window.dispatchEvent(new Event(AUTH_EVENTS.unauthorized))
    }

    if (status === 403 && error.response?.data?.code === 'PASSWORD_CHANGE_REQUIRED') {
      window.dispatchEvent(new Event(AUTH_EVENTS.passwordChangeRequired))
    }

    return Promise.reject(error)
  },
)

/** Laravel validation error body (HTTP 422). */
export interface ValidationErrorBody {
  message: string
  errors: Record<string, string[]>
}

export function isValidationError(error: unknown): error is AxiosError<ValidationErrorBody> {
  return axios.isAxiosError(error) && error.response?.status === 422
}

/** Best human-readable message for any API error (used in toasts). */
export function getErrorMessage(error: unknown, fallback = 'Something went wrong. Please try again.'): string {
  if (axios.isAxiosError(error)) {
    if (!error.response) return 'Cannot reach the server. Check your connection.'
    const data = error.response.data as Partial<ValidationErrorBody> | undefined
    if (data?.errors) {
      const first = Object.values(data.errors)[0]?.[0]
      if (first) return first
    }
    if (data?.message) return data.message
  }
  if (error instanceof Error && error.message) return error.message
  return fallback
}
