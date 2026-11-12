import { PageHeader } from '@/components/common/PageHeader'
import { Card, CardContent, CardHeader, CardTitle } from '@/components/ui/card'
import { ChangePasswordForm } from '../components/ChangePasswordForm'

/** "Change password" from the profile menu (inside the admin layout). */
export function AccountPasswordPage() {
  return (
    <>
      <PageHeader title="Change password" description="Update the password you use to sign in to HealthUP." />
      <Card className="max-w-lg">
        <CardHeader>
          <CardTitle>New password</CardTitle>
        </CardHeader>
        <CardContent>
          <ChangePasswordForm />
        </CardContent>
      </Card>
    </>
  )
}
