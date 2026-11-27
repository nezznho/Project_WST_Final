# HealthUP API reference (Super Admin)

Base URL (local): `http://localhost:8080`. Every admin route lives under **`/api/v1/admin`** and passes, in order:

`auth:sanctum` → `active` (account still active) → `password.changed` (no pending forced change) → `role:super_admin` → `permission:<module.action>`

| Response | Meaning |
|---|---|
| `401` | Not signed in, or the account was deactivated |
| `403` | Missing role or permission; `{"code":"PASSWORD_CHANGE_REQUIRED"}` when a password change is pending |
| `419` | CSRF token missing or expired (call `GET /sanctum/csrf-cookie` again) |
| `422` | Validation error: `{ message, errors: { field: [..] } }` |

**List endpoints** accept `?page`, `?per_page` (max 100), `?search`, `?sort`, `?direction=asc|desc` and the filters listed below. They return Laravel's paginated shape: `{ data: [], links: {}, meta: { current_page, last_page, per_page, total, from, to } }`.

## Authentication (shared)

| Method | Path | Notes |
|---|---|---|
| GET | `/sanctum/csrf-cookie` | Sets the `XSRF-TOKEN` cookie. Call before login. |
| POST | `/login` | `{ login (email or username), password, remember? }`. Rate-limited (5/min). Locks the account after N failures (from Settings). |
| POST | `/logout` | Ends the session (logged). |
| GET | `/api/v1/me` | Current user, `roles[]` and `permissions[]`. |
| PUT | `/api/v1/me/password` | `{ current_password, password, password_confirmation }`. Uses the password policy from Settings. |
| GET | `/branding` | Public: office name, logo URL, maintenance flag. |

## Token authentication (Postman and other API clients)

These routes use a **Bearer token** instead of the cookie session, so no CSRF step is needed. Send `Accept: application/json`, then put the returned `access_token` in Postman under **Authorization → Bearer Token**. Tokens expire after `SANCTUM_TOKEN_EXPIRATION` minutes (default 1440 = 24 hours). Every `/api/v1/...` route, admin routes included, accepts the token.

| Method | Path | Notes |
|---|---|---|
| POST | `/api/v1/auth/register` | Public. `{ first_name, last_name, email, password, password_confirmation, middle_name?, username?, contact_number? }` → 201 with `data.access_token`. Always creates a **citizen** account: no staff or admin access. |
| POST | `/api/v1/auth/login` | Public. `{ login (email or username), password }` → `data.access_token`. Same lockout, inactive-account and maintenance checks as `/login`. |
| GET | `/api/v1/auth/me` | The user that owns the token, with `roles[]` and `permissions[]`. |
| POST | `/api/v1/auth/refresh` | Revokes the current token and returns a new one. |
| POST | `/api/v1/auth/logout` | Revokes the current token. |

Rate limit: 5 attempts per minute on register and login.

## Admin endpoints

| # | Method | Path | Permission | Filters / body |
|---|---|---|---|---|
| 1 | GET | `/dashboard/summary` | dashboard.view | KPIs plus the `attention` block |
| | GET | `/dashboard/charts` | dashboard.view | appointments per day, by department, documents by status, registrations per month, top services |
| | GET | `/dashboard/recent-activity` | dashboard.view | latest 10 audit events |
| 2 | GET | `/staff` | staff.view | `department_id, status, role` |
| | POST | `/staff` | staff.create | personal info, `department_id, position, employee_id, role, password_mode=manual\|invite, password?` → `meta.temporary_password` for invites |
| | GET | `/staff/{id}` | staff.view | includes `effective_permissions` |
| | PUT | `/staff/{id}` | staff.update | same as POST, without password fields |
| | PATCH | `/staff/{id}/status` | staff.deactivate | `{ status, reason? }`. Can't target yourself or the last active Super Admin. |
| | POST | `/staff/{id}/reset-password` | staff.reset_password | `{ send_email? }` → `temporary_password` (shown once) |
| | PUT | `/staff/{id}/permissions` | roles.manage | `{ permissions: [] }` direct overrides |
| 3 | GET | `/roles` | roles.view | |
| | POST / PUT / DELETE | `/roles`, `/roles/{id}` | roles.manage | system roles can't be deleted |
| | PUT | `/roles/{id}/permissions` | roles.manage | `{ permissions: [] }` (super_admin is locked) |
| | GET | `/permissions` | roles.view | grouped by module |
| | GET | `/departments` | (any admin) | `active=1` |
| | POST / PUT | `/departments`, `/departments/{id}` | departments.manage | `{ code, name, description?, is_active }` |
| 4 | GET | `/patients` | patients.view | **masked** list. `barangay, registration_status, sex, has_account, from, to` |
| | GET | `/patients/barangays` | patients.view | barangay list |
| | GET | `/patients/{id}` | patients.view_full_profile | full profile and service summary (no clinical data). **Audit-logged.** |
| | PUT | `/patients/{id}` | patients.update | demographics |
| | PATCH | `/patients/{id}/verification` | patients.verify | `{ status: verified\|rejected, remarks (required to reject) }` |
| | PATCH | `/patients/{id}/account-status` | patients.update | `{ status }` of the linked citizen account |
| 5 | GET | `/services`, `/services/{id}` | services.view | `department_id, category, is_available` |
| | POST / PUT | `/services`, `/services/{id}` | services.manage | fee, processing_days, operating_days[], slots_per_day … |
| | PATCH | `/services/{id}/availability` | services.manage | `{ is_available }` |
| | GET / POST | `/services/{id}/requirements` | services.view / manage | |
| | PUT / DELETE | `/services/{id}/requirements/{rid}` | services.manage | |
| | PUT | `/services/{id}/requirements/reorder` | services.manage | `{ ids: [] }` (every requirement exactly once) |
| 6 | GET | `/appointments`, `/appointments/{id}` | appointments.view | `from, to, status, healthcare_service_id, department_id, assigned_staff_id, source` |
| | GET | `/appointments/calendar` | appointments.view | `month=YYYY-MM, healthcare_service_id?` → per day: booked, capacity, utilization |
| | PATCH | `/appointments/{id}/cancel` | appointments.cancel | `{ reason }` (required, logged) |
| 7 | GET | `/consultations` | consultations.view | `from, to, department_id, attended_by, status`. No complaint or diagnosis. Confidential rows: "Confidential record". |
| | GET | `/consultations/stats` | consultations.view | per department, per day |
| 8 | GET | `/laboratory-requests` | laboratory.view | `status, test_type, from, to, overdue=1`. **Never** result values. |
| | GET | `/laboratory-requests/stats` | laboratory.view | counts per stage, average turnaround, overdue |
| 9 | GET | `/programs/summary` | programs.view | per program: active, new this month, follow-ups this week, missed |
| | GET | `/programs/{program}/records` | programs.view | TB and RTI/STI/HIV return `{ confidential: true, aggregates }` only |
| | GET | `/programs/{program}/stats` | programs.view | by month and status (plus by barangay for non-confidential programs) |
| 10 | GET | `/document-applications`, `/{id}` | documents.view | `document_type, status, from, to, overdue=1`. Timeline and file metadata only. |
| | GET | `/document-applications/stats` | documents.view | average processing time and overdue per type |
| 11 | GET | `/reports` | reports.generate | report types |
| | GET | `/reports/{type}` | reports.generate | `from, to, department`. Types: service-utilization, appointments, patient-registrations, document-applications, program-summary, laboratory-turnaround, feedback-summary |
| | GET | `/reports/{type}/export` | reports.export | `format=pdf\|xlsx\|csv` (+ the same filters). **Audit-logged.** |
| 12 | GET / POST / PUT / DELETE | `/announcements[/{id}]` | announcements.manage | `audience, priority, state=draft\|scheduled\|live\|expired` |
| | PATCH | `/announcements/{id}/publish` | announcements.manage | `{ is_published }` |
| | GET / PUT | `/notification-templates[/{id}]` | notifications.manage | `meta.placeholders` lists `{patient_name}` etc. |
| | GET | `/notifications/logs` | notifications.manage | `channel, status, from, to` |
| 13 | GET | `/audit-logs`, `/audit-logs/{id}` | audit.view | `user_id, action, module, from, to, ip_address`. Detail includes old/new values. Read-only. |
| | GET | `/audit-logs/filters` | audit.view | distinct actions and modules |
| | GET | `/audit-logs/export` | audit.export | CSV with the same filters (the export is logged) |
| | GET | `/login-activities` | audit.view | `status=success\|failed\|logout, from, to` |
| 14 | GET | `/settings` | settings.manage | grouped by tab |
| | PUT | `/settings/{group}` | settings.manage | group = general, security, appointments, maintenance (cache refreshed) |
| | POST | `/settings/logo` | settings.manage | multipart `logo` (png/jpg/webp, ≤ 1 MB) |
| 15 | GET | `/backups` | backups.manage | |
| | POST | `/backups` | backups.manage | `{ password }` → 202, queued job |
| | POST | `/backups/{id}/download-link` | backups.manage | `{ password }` → signed URL valid for 5 minutes |
| | GET | `/backups/{id}/download` | backups.manage + signed URL | streams the zip |
| | DELETE | `/backups/{id}` | backups.manage | `{ password }` |
| 16 | GET | `/feedback`, `/feedback/{id}` | feedback.view | `type, rating, healthcare_service_id, status, from, to` |
| | PATCH | `/feedback/{id}` | feedback.manage | `{ status, response (required to resolve) }` |
| | GET | `/feedback/stats` | feedback.view | average rating per service, rating distribution, complaints per month |

Every create, update and delete on audited models (users, patients, services, appointments, announcements, settings, …) writes to `audit_logs` automatically. Passwords, diagnoses, results and PhilHealth numbers are stored there as `[REDACTED]`.
