/**
 * Mirror of backend/app/Support/PermissionCatalog.php.
 * Keep the two in sync when permissions are added.
 */
export const PERMISSION_CATALOG: Record<string, Record<string, string>> = {
  dashboard: { view: 'View the admin dashboard' },
  staff: {
    view: 'View staff accounts',
    create: 'Create staff accounts',
    update: 'Edit staff accounts',
    deactivate: 'Deactivate / reactivate staff accounts',
    reset_password: 'Reset staff passwords',
  },
  roles: { view: 'View roles and permissions', manage: 'Create, edit and delete roles; assign permissions' },
  departments: { manage: 'Create and edit departments' },
  patients: {
    view: 'View patient list (masked)',
    view_full_profile: 'View full patient profile (audit-logged)',
    update: 'Edit patient demographics',
    verify: 'Verify or reject patient registrations',
  },
  services: { view: 'View healthcare services', manage: 'Manage healthcare services and requirements' },
  appointments: { view: 'View appointments', cancel: 'Cancel appointments' },
  consultations: { view: 'View consultation records (no clinical content)' },
  laboratory: { view: 'View laboratory requests (no result values)' },
  programs: { view: 'View healthcare program records', view_confidential: 'View confidential program details (TB, RTI/STI/HIV)' },
  documents: { view: 'View document applications' },
  reports: { generate: 'Generate reports', export: 'Export reports (PDF, Excel, CSV)' },
  announcements: { manage: 'Manage announcements' },
  notifications: { manage: 'Manage notification templates and view logs' },
  audit: { view: 'View the audit trail and login activity', export: 'Export the audit trail' },
  settings: { manage: 'Manage system settings' },
  backups: { manage: 'Create, download and delete backups' },
  feedback: { view: 'View feedback', manage: 'Respond to and resolve feedback' },
}

export const ALL_PERMISSIONS = Object.entries(PERMISSION_CATALOG).flatMap(([module, actions]) =>
  Object.keys(actions).map((action) => `${module}.${action}`),
)

/** Least privilege: Super Admin does not see confidential program details. */
export const SUPER_ADMIN_PERMISSIONS = ALL_PERMISSIONS.filter((p) => p !== 'programs.view_confidential').sort()

export const STAFF_PERMISSIONS = [
  'patients.view',
  'appointments.view',
  'consultations.view',
  'laboratory.view',
  'programs.view',
  'documents.view',
].sort()
