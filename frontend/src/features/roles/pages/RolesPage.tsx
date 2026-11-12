import { useSearchParams } from 'react-router-dom'
import { PageHeader } from '@/components/common/PageHeader'
import { Tabs, TabsContent, TabsList, TabsTrigger } from '@/components/ui/tabs'
import { DepartmentsPanel } from '../components/DepartmentsPanel'
import { RolesPanel } from '../components/RolesPanel'

export function RolesPage() {
  const [params, setParams] = useSearchParams()
  const tab = params.get('tab') ?? 'roles'

  return (
    <>
      <PageHeader title="Roles and Permissions" description="Who can do what in HealthUP. Changes take effect on the user's next request and are written to the audit trail." />
      <Tabs value={tab} onValueChange={(v) => setParams({ tab: v }, { replace: true })}>
        <TabsList>
          <TabsTrigger value="roles">Roles and permission matrix</TabsTrigger>
          <TabsTrigger value="departments">Departments</TabsTrigger>
        </TabsList>
        <TabsContent value="roles"><RolesPanel /></TabsContent>
        <TabsContent value="departments"><DepartmentsPanel /></TabsContent>
      </Tabs>
    </>
  )
}
