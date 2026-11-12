import { lazy, Suspense, type ReactNode } from 'react'
import { createBrowserRouter, Navigate, type RouteObject } from 'react-router-dom'
import { AdminLayout } from '@/components/layout/AdminLayout'
import { Skeleton } from '@/components/ui/skeleton'
import { AccountPasswordPage } from '@/features/auth/pages/AccountPasswordPage'
import { ForcePasswordChangePage } from '@/features/auth/pages/ForcePasswordChangePage'
import { LoginPage } from '@/features/auth/pages/LoginPage'
import { ForbiddenPage } from '@/pages/ForbiddenPage'
import { NotFoundPage } from '@/pages/NotFoundPage'
import { GuestOnly, RequireAuth, RequireSuperAdmin, RoutePermission } from './guards'

/*
 * Feature pages are lazy-loaded: each module becomes its own JS chunk,
 * so the first load stays small.
 */
const named = <T extends string>(loader: () => Promise<Record<T, React.ComponentType>>, name: T) =>
  lazy(() => loader().then((m) => ({ default: m[name] })))

const DashboardPage = named(() => import('@/features/dashboard/pages/DashboardPage'), 'DashboardPage')
const StaffListPage = named(() => import('@/features/staff/pages/StaffListPage'), 'StaffListPage')
const RolesPage = named(() => import('@/features/roles/pages/RolesPage'), 'RolesPage')
const PatientListPage = named(() => import('@/features/patients/pages/PatientListPage'), 'PatientListPage')
const PatientProfilePage = named(() => import('@/features/patients/pages/PatientProfilePage'), 'PatientProfilePage')
const ServicesPage = named(() => import('@/features/services/pages/ServicesPage'), 'ServicesPage')
const AppointmentsPage = named(() => import('@/features/appointments/pages/AppointmentsPage'), 'AppointmentsPage')
const ConsultationsPage = named(() => import('@/features/consultations/pages/ConsultationsPage'), 'ConsultationsPage')
const LaboratoryPage = named(() => import('@/features/laboratory/pages/LaboratoryPage'), 'LaboratoryPage')
const ProgramsPage = named(() => import('@/features/programs/pages/ProgramsPage'), 'ProgramsPage')
const ProgramDetailPage = named(() => import('@/features/programs/pages/ProgramDetailPage'), 'ProgramDetailPage')
const DocumentsPage = named(() => import('@/features/documents/pages/DocumentsPage'), 'DocumentsPage')
const ReportsPage = named(() => import('@/features/reports/pages/ReportsPage'), 'ReportsPage')
const NotificationsPage = named(() => import('@/features/notifications/pages/NotificationsPage'), 'NotificationsPage')
const AuditPage = named(() => import('@/features/audit/pages/AuditPage'), 'AuditPage')
const SettingsPage = named(() => import('@/features/settings/pages/SettingsPage'), 'SettingsPage')
const BackupsPage = named(() => import('@/features/backups/pages/BackupsPage'), 'BackupsPage')
const FeedbackPage = named(() => import('@/features/feedback/pages/FeedbackPage'), 'FeedbackPage')

function PageFallback() {
  return (
    <div className="space-y-4" role="status" aria-label="Loading page">
      <Skeleton className="h-8 w-64" />
      <Skeleton className="h-4 w-96 max-w-full" />
      <Skeleton className="h-72" />
    </div>
  )
}

/** A permission-guarded, lazy admin page. `handle.crumb` feeds the breadcrumbs. */
function page(path: string, crumb: string, permission: string, element: ReactNode, extra: Partial<RouteObject> = {}): RouteObject {
  return {
    path,
    handle: { crumb },
    element: (
      <RoutePermission permission={permission}>
        <Suspense fallback={<PageFallback />}>{element}</Suspense>
      </RoutePermission>
    ),
    ...extra,
  } as RouteObject
}

export const router = createBrowserRouter([
  { path: '/login', element: <GuestOnly><LoginPage /></GuestOnly> },
  { path: '/change-password', element: <RequireAuth><ForcePasswordChangePage /></RequireAuth> },
  { path: '/forbidden', element: <RequireAuth><ForbiddenPage /></RequireAuth> },

  {
    element: <RequireSuperAdmin />,
    children: [
      {
        element: <AdminLayout />,
        children: [
          { index: true, element: <Navigate to="/dashboard" replace /> },
          page('dashboard', 'Dashboard', 'dashboard.view', <DashboardPage />),
          page('staff', 'Staff Management', 'staff.view', <StaffListPage />),
          {
            path: 'patients',
            handle: { crumb: 'Patient Management' },
            children: [
              page('', 'Patients', 'patients.view', <PatientListPage />, { index: true, path: undefined, handle: {} }),
              page(':id', 'Profile', 'patients.view_full_profile', <PatientProfilePage />),
            ],
          },
          page('roles', 'Roles and Permissions', 'roles.view', <RolesPage />),
          page('services', 'Healthcare Services', 'services.view', <ServicesPage />),
          page('appointments', 'Appointment Monitoring', 'appointments.view', <AppointmentsPage />),
          page('consultations', 'Consultations', 'consultations.view', <ConsultationsPage />),
          page('laboratory', 'Laboratory', 'laboratory.view', <LaboratoryPage />),
          {
            path: 'programs',
            handle: { crumb: 'Healthcare Programs' },
            children: [
              page('', 'Programs', 'programs.view', <ProgramsPage />, { index: true, path: undefined, handle: {} }),
              page(':program', 'Program', 'programs.view', <ProgramDetailPage />),
            ],
          },
          page('documents', 'Document Applications', 'documents.view', <DocumentsPage />),
          page('reports', 'Reports and Analytics', 'reports.generate', <ReportsPage />),
          page('notifications', 'Notifications', 'announcements.manage', <NotificationsPage />),
          page('audit', 'Audit Trail', 'audit.view', <AuditPage />),
          {
            path: 'settings',
            handle: { crumb: 'System Settings' },
            children: [
              page('', 'General', 'settings.manage', <SettingsPage />, { index: true, path: undefined }),
              page('backups', 'Backup and Recovery', 'backups.manage', <BackupsPage />),
            ],
          },
          page('feedback', 'Feedback', 'feedback.view', <FeedbackPage />),

          { path: 'account/password', handle: { crumb: 'Change password' }, element: <AccountPasswordPage /> },
          { path: '*', handle: { crumb: 'Not found' }, element: <NotFoundPage /> },
        ],
      },
    ],
  },
])
