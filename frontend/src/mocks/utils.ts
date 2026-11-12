import { delay, HttpResponse } from 'msw'
import { mockSession } from './session'

/** Small random latency so loading states are visible in demos. */
export const latency = () => delay(250 + Math.random() * 350)

export const unauthenticated = () => HttpResponse.json({ message: 'Unauthenticated.' }, { status: 401 })

export const forbidden = () =>
  HttpResponse.json({ message: 'You do not have permission to perform this action.' }, { status: 403 })

/** Laravel-style 422 response. */
export const validationError = (errors: Record<string, string[]>) =>
  HttpResponse.json({ message: Object.values(errors)[0][0], errors }, { status: 422 })

/**
 * Same checks as the backend's admin route group:
 * auth:sanctum + active + password.changed + role:super_admin.
 * Returns an error response, or null when the request may continue.
 */
export function guardAdmin() {
  const account = mockSession.current()
  if (!account) return unauthenticated()
  if (account.user.must_change_password) {
    return HttpResponse.json(
      { message: 'You must change your password before continuing.', code: 'PASSWORD_CHANGE_REQUIRED' },
      { status: 403 },
    )
  }
  if (!account.user.roles.includes('super_admin')) return forbidden()
  return null
}
