import { QueryClientProvider } from '@tanstack/react-query'
import { useEffect } from 'react'
import { RouterProvider } from 'react-router-dom'
import { Toaster } from 'sonner'
import { authKeys } from '@/features/auth/hooks'
import type { AuthUser } from '@/features/auth/types'
import { AUTH_EVENTS } from '@/lib/http'
import { queryClient } from '@/lib/query-client'
import { router } from '@/routes/router'

/**
 * Reacts to auth events raised by the Axios interceptor (lib/http.ts).
 * Setting the "me" query makes the route guards redirect automatically.
 */
function useAuthEvents() {
  useEffect(() => {
    const onUnauthorized = () => {
      const wasSignedIn = !!queryClient.getQueryData(authKeys.me)
      queryClient.setQueryData(authKeys.me, null)
      if (wasSignedIn) router.navigate('/login', { replace: true })
    }
    const onPasswordChangeRequired = () => {
      queryClient.setQueryData<AuthUser | null>(authKeys.me, (user) => (user ? { ...user, must_change_password: true } : user))
    }

    window.addEventListener(AUTH_EVENTS.unauthorized, onUnauthorized)
    window.addEventListener(AUTH_EVENTS.passwordChangeRequired, onPasswordChangeRequired)
    return () => {
      window.removeEventListener(AUTH_EVENTS.unauthorized, onUnauthorized)
      window.removeEventListener(AUTH_EVENTS.passwordChangeRequired, onPasswordChangeRequired)
    }
  }, [])
}

export default function App() {
  useAuthEvents()

  return (
    <QueryClientProvider client={queryClient}>
      <RouterProvider router={router} />
      <Toaster position="top-right" richColors closeButton />
    </QueryClientProvider>
  )
}
