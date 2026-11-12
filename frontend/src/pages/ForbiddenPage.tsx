import { ShieldX } from 'lucide-react'
import { Link, useNavigate } from 'react-router-dom'
import { EmptyState } from '@/components/common/EmptyState'
import { Button } from '@/components/ui/button'
import { Card } from '@/components/ui/card'
import { useLogout } from '@/features/auth/hooks'

/**
 * 403 screen.
 *  - embedded: inside the admin layout (user is a Super Admin but lacks one permission)
 *  - standalone: signed-in user who is not a Super Admin at all
 */
export function ForbiddenPage({ embedded = false }: { embedded?: boolean }) {
  const logout = useLogout()
  const navigate = useNavigate()

  const content = (
    <EmptyState
      icon={ShieldX}
      title="You don't have access to this page"
      description={
        embedded
          ? 'Your account does not have the permission required for this module. Contact the system administrator if you need access.'
          : 'This portal is for the HealthUP Super Administrator only. Staff and citizen portals will be available separately.'
      }
      action={
        embedded ? (
          <Button asChild variant="outline">
            <Link to="/dashboard">Back to dashboard</Link>
          </Button>
        ) : (
          <Button variant="outline" onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/login') })}>
            Sign in with a different account
          </Button>
        )
      }
    />
  )

  if (embedded) return <Card>{content}</Card>

  return (
    <div className="flex min-h-screen items-center justify-center px-4">
      <Card className="w-full max-w-lg">{content}</Card>
    </div>
  )
}
