import { Checkbox } from '@/components/ui/form-controls'
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from '@/components/ui/table'
import { humanize } from '@/lib/utils'
import type { PermissionGroup } from '../types'

interface Props {
  groups: PermissionGroup[]
  selected: Set<string>
  onToggle: (permission: string, checked: boolean) => void
  disabled?: boolean
  /** Permissions that cannot be granted here (shown disabled) */
  blocked?: string[]
  /** Permissions inherited from the role (shown checked + disabled) */
  inherited?: Set<string>
}

/**
 * Permission matrix: one row per module, one checkbox per action.
 * Columns are the union of all actions so the grid lines up.
 */
export function PermissionMatrix({ groups, selected, onToggle, disabled, blocked = [], inherited }: Props) {
  const actions = Array.from(new Set(groups.flatMap((g) => g.permissions.map((p) => p.action))))

  return (
    <div className="rounded-lg border">
      <Table>
        <TableHeader>
          <TableRow className="hover:bg-transparent">
            <TableHead className="sticky left-0 bg-muted">Module</TableHead>
            {actions.map((a) => (
              <TableHead key={a} className="text-center">{humanize(a)}</TableHead>
            ))}
            <TableHead className="text-center">All</TableHead>
          </TableRow>
        </TableHeader>
        <TableBody>
          {groups.map((group) => {
            const grantable = group.permissions.filter((p) => !blocked.includes(p.name) && !inherited?.has(p.name))
            const allOn = grantable.length > 0 && grantable.every((p) => selected.has(p.name))
            return (
              <TableRow key={group.module}>
                <TableCell className="sticky left-0 bg-card font-medium">{group.label}</TableCell>
                {actions.map((action) => {
                  const perm = group.permissions.find((p) => p.action === action)
                  if (!perm) return <TableCell key={action} className="text-center text-muted-foreground/40">·</TableCell>
                  const isInherited = inherited?.has(perm.name) ?? false
                  const isBlocked = blocked.includes(perm.name)
                  return (
                    <TableCell key={action} className="text-center">
                      <Checkbox
                        checked={isInherited || selected.has(perm.name)}
                        disabled={disabled || isBlocked || isInherited}
                        onChange={(e) => onToggle(perm.name, e.target.checked)}
                        aria-label={`${group.label}: ${perm.description}`}
                        title={isBlocked ? 'Not allowed for this account (least privilege)' : isInherited ? 'Granted by the role' : perm.description}
                      />
                    </TableCell>
                  )
                })}
                <TableCell className="text-center">
                  <Checkbox
                    checked={allOn}
                    disabled={disabled || grantable.length === 0}
                    onChange={(e) => grantable.forEach((p) => onToggle(p.name, e.target.checked))}
                    aria-label={`All ${group.label} permissions`}
                  />
                </TableCell>
              </TableRow>
            )
          })}
        </TableBody>
      </Table>
    </div>
  )
}
