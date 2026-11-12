import { ensureCsrfCookie, http } from '@/lib/http'
import type { ApiResource, MessageResponse } from '@/types/api'
import type { AuthUser, ChangePasswordPayload, LoginPayload } from './types'

export const authApi = {
  /** Sanctum SPA login: get the CSRF cookie first, then start the session. */
  async login(payload: LoginPayload): Promise<AuthUser> {
    await ensureCsrfCookie()
    const { data } = await http.post<ApiResource<AuthUser>>('/login', payload)
    return data.data
  },

  async logout(): Promise<void> {
    await http.post('/logout')
  },

  async me(): Promise<AuthUser> {
    const { data } = await http.get<ApiResource<AuthUser>>('/api/v1/me')
    return data.data
  },

  async changePassword(payload: ChangePasswordPayload): Promise<MessageResponse> {
    const { data } = await http.put<MessageResponse>('/api/v1/me/password', payload)
    return data
  },
}
