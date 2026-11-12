import { KeyRound } from 'lucide-react'
import { Navigate, useNavigate } from 'react-router-dom'
import { BrandMark } from '@/components/layout/BrandMark'
import { Button } from '@/components/ui/button'
import { Card, CardContent, CardDescription, CardHeader, CardTitle } from '@/components/ui/card'
import { ChangePasswordForm } from '../components/ChangePasswordForm'
import { useLogout, useMe } from '../hooks'

/** Shown after login when the account is flagged "must change password". */
export function ForcePasswordChangePage() {
  const { data: user } = useMe()
  const logout = useLogout()
  const navigate = useNavigate()

  if (user && !user.must_change_password) return <Navigate to="/dashboard" replace />

  return (
    <div className="flex min-h-screen items-center justify-center px-4 py-12">
      <div className="w-full max-w-md">
        <BrandMark className="mb-6 justify-center" />
        <Card>
          <CardHeader>
            <span className="mb-1 grid size-10 place-items-center rounded-full bg-accent text-primary">
              <KeyRound className="size-5" />
            </span>
            <CardTitle className="text-lg">Set a new password</CardTitle>
            <CardDescription>
              For your security, please replace the temporary password you were given before continuing.
            </CardDescription>
          </CardHeader>
          <CardContent>
            <ChangePasswordForm onSuccess={() => navigate('/dashboard', { replace: true })} />
          </CardContent>
        </Card>
        <div className="mt-4 text-center">
          <Button variant="link" size="sm" onClick={() => logout.mutate(undefined, { onSettled: () => navigate('/login') })}>
            Sign out instead
          </Button>
        </div>
      </div>
    </div>
  )
}
