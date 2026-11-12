import { http, HttpResponse, type DefaultBodyType, type HttpResponseResolver, type PathParams } from 'msw'
import { mockSession } from '../session'
import { guardAdmin, latency } from '../utils'

const ADMIN = '*/api/v1/admin'

type Method = 'get' | 'post' | 'put' | 'patch' | 'delete'

/**
 * Register an admin endpoint: adds latency and the same checks as the
 * Laravel route group (signed in, password changed, super_admin role).
 */
export function admin(method: Method, path: string, resolver: HttpResponseResolver<PathParams, DefaultBodyType>) {
  return http[method](ADMIN + path, async (info) => {
    await latency()
    return guardAdmin() ?? resolver(info)
  })
}

export const ok = (data: unknown, extra: Record<string, unknown> = {}) => HttpResponse.json({ data, ...extra })
export const json = (body: unknown, status = 200) => HttpResponse.json(body as Record<string, unknown>, { status })
export const noContent = () => new HttpResponse(null, { status: 204 })
export const notFound = () => HttpResponse.json({ message: 'Not found.' }, { status: 404 })
export const unprocessable = (message: string) => HttpResponse.json({ message }, { status: 422 })
export const currentUserId = () => mockSession.current()?.user.id ?? 1
export const currentPassword = () => mockSession.current()?.password ?? ''
