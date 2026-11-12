import { http, HttpResponse } from 'msw'
import { authHandlers } from './auth'
import { dashboardHandlers } from './dashboard'
import { operationsHandlers } from './operations'
import { peopleHandlers } from './people'
import { systemHandlers } from './system'

/**
 * Every mock handler, matching the Laravel API contract (see docs/API.md).
 *  - auth.ts        login, logout, me, change password
 *  - dashboard.ts   dashboard summary, charts, recent activity
 *  - people.ts      staff, roles, permissions, departments, patients
 *  - operations.ts  services, appointments, consultations, laboratory, programs, documents
 *  - system.ts      reports, notifications, audit trail, settings, backups, feedback
 */
export const handlers = [
  http.get('*/branding', () => HttpResponse.json({ data: { mho_name: 'Municipal Health Office of Bongabong', logo_url: null, maintenance_mode: false } })),
  ...authHandlers,
  ...dashboardHandlers,
  ...peopleHandlers,
  ...operationsHandlers,
  ...systemHandlers,
]
