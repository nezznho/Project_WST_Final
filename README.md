# HealthUP · Super Admin Module

**HealthUP: Integrated Community Operation Platform for MHO Bongabong**
(Municipal Health Office, Bongabong, Oriental Mindoro)

This repository contains the **Super Admin** entity. The database, roles and API are already designed for the Staff and Patient/Citizen portals, which will be built next.

| Part | Stack |
|---|---|
| `backend/` | Laravel 13 · PHP 8.3 · MySQL 8 · Sanctum (SPA cookie auth) · spatie/laravel-permission · spatie/laravel-backup · dompdf · Laravel Excel |
| `frontend/` | React 18 · Vite 7 · TypeScript · React Router 6 · TanStack Query/Table · React Hook Form + Zod · Tailwind 4 + shadcn/ui · Recharts · MSW |
| `docs/API.md` | Endpoint reference |

---

## 1. Setup

### Backend (http://localhost:8080)

```bash
cd backend
composer install
copy .env.example .env        # macOS/Linux: cp .env.example .env
php artisan key:generate
```

Edit `backend/.env`:

```dotenv
DB_DATABASE=healthup
DB_USERNAME=root
DB_PASSWORD=                         # your MySQL password
SUPER_ADMIN_PASSWORD=ChooseAStrong1  # required by the seeder
DB_DUMP_BINARY_PATH="C:/Program Files/MySQL/MySQL Server 8.0/bin"   # folder with mysqldump (for backups)
```

```bash
mysql -u root -p -e "CREATE DATABASE healthup CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
php artisan migrate --seed      # schema and about 6 months of realistic demo data
php artisan serve               # uses SERVER_PORT=8080 from .env
php artisan queue:work          # second terminal: runs backups
php artisan schedule:work       # optional, third terminal: daily 1:00 AM backup
```

> **Port 8080, not 8000:** on many Windows PCs port 8000 is reserved by the system, and `php artisan serve` fails with *"access a socket in a way forbidden"*.
> **Production / no demo data:** set `SEED_DEMO_DATA=false` before seeding. This creates only roles, departments, settings, services and the Super Admin.

### Frontend (http://localhost:5173)

```bash
cd frontend
npm install
copy .env.example .env
npm run dev
```

Open **http://localhost:5173**. Use `localhost`, not `127.0.0.1`, because cookies are tied to the host name.

### Frontend-only demo (no backend)

Set `VITE_USE_MOCKS=true` in `frontend/.env` and restart `npm run dev`. Mock Service Worker (`src/mocks/`) answers every endpoint with the same JSON shapes as Laravel, using generated data.

## 2. Default credentials

| Account | Login | Password |
|---|---|---|
| Super Admin | `admin@healthup.local` or `superadmin` | `SUPER_ADMIN_PASSWORD` from `backend/.env` |
| Second Super Admin (seeded) | `rvillanueva@healthup.local` | `Staff@2026` |
| Seeded staff (2–3 per department) | see Staff Management | `Staff@2026` |
| Seeded citizens | (no portal yet) | `Citizen@2026` |

Mock mode: `admin@healthup.local` / `HealthUp@2026`, `newadmin@healthup.local` / `Temp@2026` (forced password change), `nurse@healthup.local` / `Staff@2026` (staff; gets the "no access" screen).

**Change every default password before real use.**

## 3. Sanctum and CORS for local development

```
Browser (localhost:5173)                     Laravel (localhost:8080)
  GET  /sanctum/csrf-cookie   ───────────▶   XSRF-TOKEN + session cookies
  POST /login                 ───────────▶   lockout/status checks, session started
  GET  /api/v1/me             ───────────▶   user + roles + permissions
  GET  /api/v1/admin/...      ───────────▶   auth:sanctum → active → password.changed → role → permission
```

| File | Key | Value |
|---|---|---|
| `backend/.env` | `SANCTUM_STATEFUL_DOMAINS` | `localhost:5173,127.0.0.1:5173` |
| `backend/.env` | `SESSION_DOMAIN` | `localhost` |
| `backend/.env` | `FRONTEND_URL` | `http://localhost:5173` (the CORS allowed origin; credentials enabled in `config/cors.php`) |
| `frontend/.env` | `VITE_API_URL` | `http://localhost:8080` |

Axios is created with `withCredentials: true` and `withXSRFToken: true` (`frontend/src/lib/http.ts`).

## 4. Security and privacy design (for the defense)

| Principle | Where it is enforced |
|---|---|
| **Least privilege** | The Super Admin has every permission except `programs.view_confidential` (`app/Support/PermissionCatalog.php`). Admin endpoints never select diagnoses, chief complaints, lab results or program details. TB and RTI/STI/HIV programs return aggregates only (`ProgramController`). Medico-legal documents hide file names and applicant names. |
| **RA 10173 masking** | Lists show `J*** D** S.` and `09** *** 4567` (`app/Support/Mask.php`). The full profile is behind `patients.view_full_profile`, and every view is audit-logged. |
| **Encryption at rest** | `philhealth_no`, `diagnosis`, lab `result` and program `details` use Laravel's `encrypted` cast. |
| **Audit everything** | `Auditable` trait (model events) plus `AuditLogger` (logins, views, exports, backups, permission changes). Sensitive keys are redacted, and `AuditLog` refuses updates and deletes. |
| **Account safety** | Rate-limited login, lockout after N failures, forced password change, password policy from Settings, sessions ended on deactivation, maintenance mode. |
| **Last Super Admin** | `app/Policies/UserPolicy.php`: you can't deactivate yourself, remove your own Super Admin role, or deactivate or demote the last active Super Admin. |
| **Configurable** | Departments, services, fees, schedules, requirements, templates and settings are all database-driven. Seeded values are placeholders to validate with MHO Bongabong. |
| **Civil registry boundary** | Death, exhumation and cadaver transfer model only the MHO's part (tracking and referral). |

## 5. Backup and restore

- **Create:** *System Settings → Backup and Recovery → Create backup*, after confirming your password. The job (`app/Jobs/RunBackup.php`) runs `spatie/laravel-backup` (`--only-db`) on the queue. Files are saved to `backend/storage/app/private/healthup-backups/`.
- **Scheduled:** daily at 1:00 AM, with old files cleaned up at 1:30 AM (`routes/console.php`). In production, run `php artisan schedule:run` every minute (Windows Task Scheduler or cron).
- **Download:** password confirmation, then a signed URL valid for 5 minutes. Every download is audit-logged.

### Restoring a backup (manual, authorized step)

Restoring is **intentionally not available in the app**. It replaces all current data, so it needs written approval from the MHO head, and two people should be present.

1. Turn on **Maintenance mode** (System Settings → Maintenance), then run `php artisan down`.
2. Create a fresh backup of the current state first, in case you need to roll back.
3. Unzip the chosen backup. The dump is in `db-dumps/mysql-<database>.sql`.
4. Restore into the database:
   ```bash
   mysql -u root -p -e "DROP DATABASE healthup; CREATE DATABASE healthup CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;"
   mysql -u root -p healthup < db-dumps/mysql-healthup.sql
   ```
5. Run `php artisan optimize:clear`, then `php artisan up`. Sign in, check the dashboard and the latest audit entries, then turn off maintenance mode.
6. Record the restore (date, backup file, who approved it, who performed it) in the MHO's incident log.

> The `APP_KEY` in `.env` must be the same key that encrypted the data. Encrypted columns (PhilHealth no., diagnoses, results) can't be read with a different key. Keep a secure copy of `.env`.

## 6. Tests

```bash
cd backend && php artisan test     # 54 tests: auth, lockout, 401/403, last Super Admin, masking, hidden clinical data,
                                   # confidential programs, audit logging and immutability, settings cache, backups, exports,
                                   # plus a smoke test that calls every admin GET endpoint on the full demo dataset
cd frontend && npm run build       # type-check + production build
```

## 7. Database (ERD)

```mermaid
erDiagram
    departments ||--o{ users : "has staff"
    departments ||--o{ healthcare_services : offers
    users ||--o| patients : "citizen account"
    users }o--o{ roles : "model_has_roles"
    roles }o--o{ permissions : "role_has_permissions"
    users }o--o{ permissions : "direct overrides"
    healthcare_services ||--o{ service_requirements : requires
    patients ||--o{ appointments : books
    healthcare_services ||--o{ appointments : for
    users ||--o{ appointments : "assigned staff"
    patients ||--o{ consultations : has
    appointments |o--o| consultations : "results in"
    departments ||--o{ consultations : in
    patients ||--o{ laboratory_requests : has
    patients ||--o{ program_records : "enrolled in"
    departments ||--o{ program_records : runs
    patients |o--o{ document_applications : applies
    healthcare_services |o--o{ document_applications : "processing days"
    document_applications ||--o{ document_application_logs : timeline
    document_applications ||--o{ document_application_files : uploads
    service_requirements |o--o{ document_application_files : fulfils
    patients |o--o{ feedback : gives
    healthcare_services |o--o{ feedback : about
    users |o--o{ audit_logs : performs
    users |o--o{ login_activities : attempts
    users |o--o{ announcements : writes
    users |o--o{ backups : creates
    users |o--o{ notification_logs : receives

    patients { string patient_code UK "HUP-YYYY-000001" string barangay text philhealth_no "encrypted" enum registration_status }
    users { enum user_type "super_admin|staff|citizen" enum status bool must_change_password int failed_login_attempts }
    consultations { text diagnosis "encrypted, never in admin API" bool is_confidential }
    laboratory_requests { enum status "6-stage pipeline" text result "encrypted, never in admin API" }
    program_records { enum program bool is_confidential text details "encrypted json" }
    audit_logs { string action string module json old_values json new_values string ip_address }
    system_settings { string group string key json value }
```

Other tables: `notification_templates`, `notifications` (Laravel), `sessions`, `jobs`, `cache`, `personal_access_tokens`.

## 8. Folder structure

```
backend/
  app/
    Http/Controllers/Api/V1/Auth/AuthController.php    login, logout, me, change password
    Http/Controllers/Api/V1/Admin/*Controller.php       one controller per Super Admin module (thin)
    Http/Middleware/                                    EnsureAccountIsActive, EnsurePasswordIsChanged
    Http/Requests/  Http/Resources/Admin/               validation and JSON shapes (masked vs. full)
    Models/  Models/Concerns/Auditable.php
    Policies/UserPolicy.php                             last-Super-Admin rules
    Services/  Services/Admin/                          business logic (Auth, Audit, Settings, Dashboard, Staff, Patient, Report)
    Support/                                            PermissionCatalog, Domain lists, Mask, ListQuery, PasswordPolicy
    Jobs/RunBackup.php  Exports/ReportExport.php  Notifications/
  database/migrations  seeders  factories
  resources/views/reports/pdf.blade.php                 PDF report with MHO header
  routes/web.php (login, logout, branding) · api.php (/api/v1) · console.php (scheduler)
  tests/Feature/{Auth,Admin,Audit}

frontend/src/
  components/ui/          shadcn/ui primitives (button, dialog, sheet, tabs, table, …)
  components/common/      DataTable, FilterBar, StatusBadge, ConfirmDialog, KpiCard, ChartCard, PageHeader, EmptyState, MaskedText
  components/layout/      AdminLayout, Sidebar, Topbar, Breadcrumbs
  components/charts/      shared chart palette, tooltip, legend
  features/<module>/      api.ts · hooks.ts · types.ts · components/ · pages/
                          (auth, dashboard, staff, roles, patients, services, appointments, consultations,
                           laboratory, programs, documents, reports, notifications, audit, settings, backups, feedback)
  hooks/                  usePermission, useListParams (filters in the URL), useDebounce
  lib/                    http (Axios + CSRF), api helpers, format, download
  routes/                 router (lazy-loaded pages), guards (auth, role, permission)
  mocks/                  MSW: data/db.ts (generated dataset), handlers/* for every endpoint
```

## 9. Assumptions to validate with MHO Bongabong

- Service fees, processing days, slots per day, operating days and requirements are placeholders.
- The barangay list (`config/healthup.php`) should be confirmed with the LGU.
- The lab turnaround target (72 h) is in `config/healthup.php`.
- SMS sending isn't connected to a gateway yet. Templates and the sent log exist, and email uses Laravel Mail (`MAIL_MAILER=log` locally).
"# Project_WST_Final" 
