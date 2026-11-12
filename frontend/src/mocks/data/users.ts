import type { AuthUser } from '@/features/auth/types'
import { STAFF_PERMISSIONS, SUPER_ADMIN_PERMISSIONS } from './permissions'

/** A mock account = the API shape + the password the mock login checks. */
export interface MockAccount {
  password: string
  user: AuthUser
}

/**
 * Demo accounts for VITE_USE_MOCKS=true:
 *   admin@healthup.local    / HealthUp@2026  -> Super Admin
 *   newadmin@healthup.local / Temp@2026      -> Super Admin, must change password
 *   nurse@healthup.local    / Staff@2026     -> Staff (gets the "no access" screen)
 */
export const mockAccounts: MockAccount[] = [
  {
    password: 'HealthUp@2026',
    user: {
      id: 1,
      first_name: 'System',
      middle_name: null,
      last_name: 'Administrator',
      suffix: null,
      full_name: 'System Administrator',
      email: 'admin@healthup.local',
      username: 'superadmin',
      user_type: 'super_admin',
      position: 'System Administrator',
      status: 'active',
      department: { id: 14, code: 'REC', name: 'Records/Admin' },
      must_change_password: false,
      last_login_at: new Date(Date.now() - 26 * 3600_000).toISOString(),
      roles: ['super_admin'],
      permissions: SUPER_ADMIN_PERMISSIONS,
    },
  },
  {
    password: 'Temp@2026',
    user: {
      id: 2,
      first_name: 'Maria',
      middle_name: 'Santos',
      last_name: 'Reyes',
      suffix: null,
      full_name: 'Maria S. Reyes',
      email: 'newadmin@healthup.local',
      username: 'mreyes',
      user_type: 'super_admin',
      position: 'Administrative Officer',
      status: 'active',
      department: { id: 14, code: 'REC', name: 'Records/Admin' },
      must_change_password: true,
      last_login_at: null,
      roles: ['super_admin'],
      permissions: SUPER_ADMIN_PERMISSIONS,
    },
  },
  {
    password: 'Staff@2026',
    user: {
      id: 3,
      first_name: 'Jose',
      middle_name: null,
      last_name: 'Mendoza',
      suffix: null,
      full_name: 'Jose Mendoza',
      email: 'nurse@healthup.local',
      username: 'jmendoza',
      user_type: 'staff',
      position: 'Nurse',
      status: 'active',
      department: { id: 1, code: 'OPD', name: 'Outpatient' },
      must_change_password: false,
      last_login_at: null,
      roles: ['staff'],
      permissions: STAFF_PERMISSIONS,
    },
  },
]
