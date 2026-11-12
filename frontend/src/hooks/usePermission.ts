import { useMemo } from 'react'
import { useMe } from '@/features/auth/hooks'

/**
 * Permission helpers for hiding UI the user cannot use.
 * The backend still enforces every permission; this only improves UX.
 *
 *   const { can } = usePermission()
 *   {can('staff.create') && <Button>Add staff</Button>}
 */
export function usePermission() {
  const { data: user } = useMe()

  return useMemo(() => {
    const permissions = new Set(user?.permissions ?? [])
    const roles = new Set(user?.roles ?? [])

    return {
      user,
      can: (permission: string) => permissions.has(permission),
      canAny: (list: string[]) => list.some((p) => permissions.has(p)),
      canAll: (list: string[]) => list.every((p) => permissions.has(p)),
      hasRole: (role: string) => roles.has(role),
    }
  }, [user])
}
