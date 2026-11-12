import {
  Activity,
  BarChart3,
  CalendarDays,
  ClipboardList,
  DatabaseBackup,
  FileText,
  FlaskConical,
  HeartPulse,
  LayoutDashboard,
  Megaphone,
  MessageSquareText,
  ScrollText,
  Settings,
  ShieldCheck,
  SlidersHorizontal,
  Stethoscope,
  UserRound,
  Users,
  type LucideIcon,
} from 'lucide-react'

export interface NavItem {
  label: string
  /** Absent for groups that only hold children */
  path?: string
  icon: LucideIcon
  /** Hide the item when the user lacks this permission */
  permission?: string
  children?: NavItem[]
}

/** Sidebar order follows the HealthUP Super Admin spec. */
export const navigation: NavItem[] = [
  { label: 'Dashboard', path: '/dashboard', icon: LayoutDashboard, permission: 'dashboard.view' },
  { label: 'Staff Management', path: '/staff', icon: Users, permission: 'staff.view' },
  { label: 'Patient Management', path: '/patients', icon: UserRound, permission: 'patients.view' },
  { label: 'Roles and Permissions', path: '/roles', icon: ShieldCheck, permission: 'roles.view' },
  { label: 'Healthcare Services', path: '/services', icon: Stethoscope, permission: 'services.view' },
  { label: 'Appointment Monitoring', path: '/appointments', icon: CalendarDays, permission: 'appointments.view' },
  {
    label: 'Healthcare Programs',
    icon: HeartPulse,
    children: [
      { label: 'Consultations', path: '/consultations', icon: ClipboardList, permission: 'consultations.view' },
      { label: 'Laboratory', path: '/laboratory', icon: FlaskConical, permission: 'laboratory.view' },
      { label: 'Programs', path: '/programs', icon: Activity, permission: 'programs.view' },
    ],
  },
  { label: 'Document Applications', path: '/documents', icon: FileText, permission: 'documents.view' },
  { label: 'Reports and Analytics', path: '/reports', icon: BarChart3, permission: 'reports.generate' },
  { label: 'Notifications', path: '/notifications', icon: Megaphone, permission: 'announcements.manage' },
  { label: 'Audit Trail', path: '/audit', icon: ScrollText, permission: 'audit.view' },
  {
    label: 'System Settings',
    icon: Settings,
    children: [
      { label: 'General', path: '/settings', icon: SlidersHorizontal, permission: 'settings.manage' },
      { label: 'Backup and Recovery', path: '/settings/backups', icon: DatabaseBackup, permission: 'backups.manage' },
    ],
  },
  { label: 'Feedback', path: '/feedback', icon: MessageSquareText, permission: 'feedback.view' },
]

/** Keep only the items (and group children) the user may see. */
export function filterNavigation(items: NavItem[], can: (permission: string) => boolean): NavItem[] {
  return items
    .map((item) => (item.children ? { ...item, children: filterNavigation(item.children, can) } : item))
    .filter((item) => (item.children ? item.children.length > 0 : !item.permission || can(item.permission)))
}
