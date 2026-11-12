import { http, HttpResponse } from 'msw'
import type { ChangePasswordPayload, LoginPayload } from '@/features/auth/types'
import { mockAccounts } from '../data/users'
import { mockSession } from '../session'
import { guardAdmin, latency, unauthenticated, validationError } from '../utils'

/** Failed attempts per account id; mirrors the backend lockout (5 attempts / 15 minutes). */
const failedAttempts = new Map<number, number>()
const lockedUntil = new Map<number, number>()
const MAX_ATTEMPTS = 5
const LOCKOUT_MS = 15 * 60_000

const INVALID = 'These credentials do not match our records.'

/** "*" prefix = match any origin (works with or without VITE_API_URL). */
export const authHandlers = [
  http.get('*/sanctum/csrf-cookie', () => new HttpResponse(null, { status: 204 })),

  http.post('*/login', async ({ request }) => {
    await latency()
    const body = (await request.json()) as LoginPayload
    const login = body.login?.trim().toLowerCase()

    if (!login || !body.password) {
      return validationError({ login: ['The login field is required.'] })
    }

    const account = mockAccounts.find((a) => a.user.email === login || a.user.username === login)
    if (!account) return validationError({ login: [INVALID] })

    const id = account.user.id
    const lockedTill = lockedUntil.get(id) ?? 0
    if (lockedTill > Date.now()) {
      const minutes = Math.ceil((lockedTill - Date.now()) / 60_000)
      return validationError({ login: [`This account is temporarily locked. Try again in ${minutes} minute(s).`] })
    }

    if (account.password !== body.password) {
      const attempts = (failedAttempts.get(id) ?? 0) + 1
      failedAttempts.set(id, attempts)
      if (attempts >= MAX_ATTEMPTS) lockedUntil.set(id, Date.now() + LOCKOUT_MS)
      return validationError({ login: [INVALID] })
    }

    failedAttempts.delete(id)
    lockedUntil.delete(id)
    mockSession.start(account)
    return HttpResponse.json({ data: account.user })
  }),

  http.post('*/logout', async () => {
    await latency()
    mockSession.end()
    return new HttpResponse(null, { status: 204 })
  }),

  http.get('*/api/v1/me', async () => {
    await latency()
    const account = mockSession.current()
    return account ? HttpResponse.json({ data: account.user }) : unauthenticated()
  }),

  http.put('*/api/v1/me/password', async ({ request }) => {
    await latency()
    const account = mockSession.current()
    if (!account) return unauthenticated()

    const body = (await request.json()) as ChangePasswordPayload
    const errors: Record<string, string[]> = {}

    if (body.current_password !== account.password) errors.current_password = ['The current password is incorrect.']
    if (!/^(?=.*[a-z])(?=.*[A-Z])(?=.*\d).{8,}$/.test(body.password ?? '')) {
      errors.password = ['The password must be at least 8 characters and contain upper- and lowercase letters and a number.']
    } else if (body.password !== body.password_confirmation) {
      errors.password = ['The password field confirmation does not match.']
    } else if (body.password === body.current_password) {
      errors.password = ['The new password must be different from your current password.']
    }
    if (Object.keys(errors).length) return validationError(errors)

    account.password = body.password
    account.user.must_change_password = false
    return HttpResponse.json({ message: 'Password updated successfully.' })
  }),

  http.get('*/api/v1/admin/ping', async () => {
    await latency()
    return guardAdmin() ?? HttpResponse.json({ message: 'pong', time: new Date().toISOString() })
  }),
]
