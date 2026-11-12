import { useEffect, useState } from 'react'
import { toast } from 'sonner'
import { Button } from '@/components/ui/button'
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from '@/components/ui/dialog'
import { Skeleton } from '@/components/ui/skeleton'
import { PermissionMatrix } from '@/features/roles/components/PermissionMatrix'
import { usePermissionCatalog, useRoles } from '@/features/roles/hooks'
import { getErrorMessage } from '@/lib/http'
import { useStaff, useStaffMutations } from '../hooks'

/**
 * Direct permission overrides for one account, on top of its role.
 * Example: TB-DOTS staff get programs.view_confidential here.
 */
export function StaffPermissionsDialog({ staffId, onClose }: { staffId: number | null; onClose: () => void }) {
  const staff = useStaff(staffId)
  const catalog = usePermissionCatalog()
  const roles = useRoles()
  const { setPermissions } = useStaffMutations()
  const [selected, setSelected] = useState<Set<string>>(new Set())

  useEffect(() => {
    if (staff.data) setSelected(new Set(staff.data.direct_permissions ?? []))
  }, [staff.data])

  const rolePermissions = new Set(roles.data?.find((r) => r.name === staff.data?.role)?.permissions ?? [])
  const isSuperAdmin = staff.data?.role === 'super_admin'

  const save = () =>
    staffId &&
    setPermissions.mutate(
      { id: staffId, permissions: [...selected].filter((p) => !rolePermissions.has(p)) },
      { onSuccess: () => { toast.success('Direct permissions saved.'); onClose() }, onError: (e) => toast.error(getErrorMessage(e)) },
    )

  return (
    <Dialog open={!!staffId} onOpenChange={(v) => !v && onClose()}>
      <DialogContent className="max-w-4xl">
        <DialogHeader>
          <DialogTitle>Direct permissions{staff.data ? `: ${staff.data.full_name}` : ''}</DialogTitle>
          <DialogDescription>
            Greyed, checked boxes come from the "{staff.data?.role}" role. Tick extra permissions to grant them to this account only.
            {isSuperAdmin && ' Super Admins cannot receive confidential program access.'}
          </DialogDescription>
        </DialogHeader>
        {staff.isLoading || catalog.isLoading ? (
          <Skeleton className="h-80" />
        ) : (
          <PermissionMatrix
            groups={catalog.data ?? []}
            selected={selected}
            inherited={rolePermissions}
            blocked={isSuperAdmin ? ['programs.view_confidential'] : []}
            onToggle={(p, on) => setSelected((prev) => { const n = new Set(prev); if (on) n.add(p); else n.delete(p); return n })}
          />
        )}
        <DialogFooter>
          <Button variant="outline" onClick={onClose}>Cancel</Button>
          <Button onClick={save} disabled={setPermissions.isPending || staff.isLoading}>Save permissions</Button>
        </DialogFooter>
      </DialogContent>
    </Dialog>
  )
}
