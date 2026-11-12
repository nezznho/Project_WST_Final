import type { ReactNode } from 'react'
import { Navigate, Outlet, useLocation } from 'react-router-dom'
import { FullPageLoader } from '@/components/common/FullPageLoader'
import { useMe } from '@/features/auth/hooks'
import { usePermission } from '@/hooks/usePermission'
import { ForbiddenPage } from '@/pages/ForbiddenPage'

/**
 * Wraps every admin page.
 *  1. not signed in            -> /login (remembers where the user was going)
 *  2. must change password     -> /change-password
 *  3. not a Super Admin        -> /forbidden
 */
export function RequireSuperAdmin() {
  const { data: user, isLoading } = useMe()
  const location = useLocation()

  if (isLoading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace state={{ from: location }} />
  if (user.must_change_password) return <Navigate to="/change-password" replace />
  if (!user.roles.includes('super_admin')) return <Navigate to="/forbidden" replace />

  return <Outlet />
}

/** Login page: a signed-in user goes straight to the dashboard. */
export function GuestOnly({ children }: { children: ReactNode }) {
  const { data: user, isLoading } = useMe()
  if (isLoading) return <FullPageLoader />
  if (user) return <Navigate to="/dashboard" replace />
  return <>{children}</>
}

/** Signed-in users only (no role check). Used by the forced change-password page. */
export function RequireAuth({ children }: { children: ReactNode }) {
  const { data: user, isLoading } = useMe()
  if (isLoading) return <FullPageLoader />
  if (!user) return <Navigate to="/login" replace />
  return <>{children}</>
}

/** Page-level permission check: shows the 403 screen inside the layout. */
export function RoutePermission({ permission, children }: { permission: string; children: ReactNode }) {
  const { can } = usePermission()
  return can(permission) ? <>{children}</> : <ForbiddenPage embedded />
}
