import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query'
import axios from 'axios'
import { authApi } from './api'
import type { AuthUser } from './types'

export const authKeys = {
  me: ['auth', 'me'] as const,
}

/**
 * The signed-in user, or `null` when nobody is signed in.
 * This query IS the auth state of the app; there is no separate context.
 */
export function useMe() {
  return useQuery<AuthUser | null>({
    queryKey: authKeys.me,
    queryFn: async () => {
      try {
        return await authApi.me()
      } catch (error) {
        if (axios.isAxiosError(error) && error.response?.status === 401) return null
        throw error
      }
    },
    staleTime: 5 * 60_000,
  })
}

export function useLogin() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.login,
    onSuccess: (user) => queryClient.setQueryData(authKeys.me, user),
  })
}

export function useLogout() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.logout,
    onSettled: () => {
      // Drop every cached admin query so nothing leaks into the next session
      queryClient.clear()
      queryClient.setQueryData(authKeys.me, null)
    },
  })
}

export function useChangePassword() {
  const queryClient = useQueryClient()
  return useMutation({
    mutationFn: authApi.changePassword,
    onSuccess: () => {
      queryClient.setQueryData<AuthUser | null>(authKeys.me, (user) =>
        user ? { ...user, must_change_password: false } : user,
      )
    },
  })
}
