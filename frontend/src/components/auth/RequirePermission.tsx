import type { ReactNode } from 'react'
import { usePermission } from '@/hooks/usePermission'

interface RequirePermissionProps {
  /** One permission, or a list (user needs ANY of them unless `all` is set). */
  permission: string | string[]
  all?: boolean
  /** What to render when the user lacks the permission (default: nothing). */
  fallback?: ReactNode
  children: ReactNode
}

/**
 * Render children only if the user has the permission.
 *
 *   <RequirePermission permission="staff.create">
 *     <Button>Add staff</Button>
 *   </RequirePermission>
 */
export function RequirePermission({ permission, all = false, fallback = null, children }: RequirePermissionProps) {
  const { can, canAny, canAll } = usePermission()
  const list = Array.isArray(permission) ? permission : [permission]
  const allowed = list.length === 1 ? can(list[0]) : all ? canAll(list) : canAny(list)

  return <>{allowed ? children : fallback}</>
}
