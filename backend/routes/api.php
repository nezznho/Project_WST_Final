<?php

use App\Http\Controllers\Api\V1\Admin\AnnouncementController;
use App\Http\Controllers\Api\V1\Admin\AppointmentController;
use App\Http\Controllers\Api\V1\Admin\AuditController;
use App\Http\Controllers\Api\V1\Admin\BackupController;
use App\Http\Controllers\Api\V1\Admin\ConsultationController;
use App\Http\Controllers\Api\V1\Admin\DashboardController;
use App\Http\Controllers\Api\V1\Admin\DepartmentController;
use App\Http\Controllers\Api\V1\Admin\DocumentApplicationController;
use App\Http\Controllers\Api\V1\Admin\FeedbackController;
use App\Http\Controllers\Api\V1\Admin\LaboratoryController;
use App\Http\Controllers\Api\V1\Admin\NotificationController;
use App\Http\Controllers\Api\V1\Admin\PatientController;
use App\Http\Controllers\Api\V1\Admin\PingController;
use App\Http\Controllers\Api\V1\Admin\ProgramController;
use App\Http\Controllers\Api\V1\Admin\ReportController;
use App\Http\Controllers\Api\V1\Admin\RoleController;
use App\Http\Controllers\Api\V1\Admin\ServiceController;
use App\Http\Controllers\Api\V1\Admin\SettingController;
use App\Http\Controllers\Api\V1\Admin\StaffController;
use App\Http\Controllers\Api\V1\Auth\AuthController;
use App\Http\Controllers\Api\V1\Auth\TokenAuthController;
use Illuminate\Support\Facades\Route;

/*
|--------------------------------------------------------------------------
| HealthUP API v1  (prefix: /api/v1)
|--------------------------------------------------------------------------
| Sanctum SPA auth (cookie session). Login/logout live in routes/web.php.
| Every /admin route passes: auth:sanctum -> active -> password.changed
| -> role:super_admin -> permission:<module.action>.
*/

// ---- Bearer-token auth for API clients such as Postman (the SPA uses /login with cookies)
Route::prefix('v1/auth')->name('auth.')->group(function () {
    Route::post('register', [TokenAuthController::class, 'register'])->middleware('throttle:login')->name('register');
    Route::post('login', [TokenAuthController::class, 'login'])->middleware('throttle:login')->name('login');

    Route::middleware(['auth:sanctum', 'active'])->group(function () {
        Route::get('me', [TokenAuthController::class, 'me'])->name('me');
        Route::post('refresh', [TokenAuthController::class, 'refresh'])->name('refresh');
        Route::post('logout', [TokenAuthController::class, 'logout'])->name('logout');
    });
});

Route::prefix('v1')->middleware(['auth:sanctum', 'active'])->group(function () {

    // ---- Current user (allowed even when a password change is pending)
    Route::get('me', [AuthController::class, 'me'])->name('me');
    Route::put('me/password', [AuthController::class, 'changePassword'])->name('me.password');

    // ---- Super Admin module
    Route::prefix('admin')->name('admin.')->middleware(['password.changed', 'role:super_admin'])->group(function () {
        Route::get('ping', PingController::class)->name('ping');

        // 1. Dashboard
        Route::middleware('permission:dashboard.view')->prefix('dashboard')->name('dashboard.')->group(function () {
            Route::get('summary', [DashboardController::class, 'summary'])->name('summary');
            Route::get('charts', [DashboardController::class, 'charts'])->name('charts');
            Route::get('recent-activity', [DashboardController::class, 'recentActivity'])->name('recent-activity');
        });

        // 2. Staff Management
        Route::get('staff', [StaffController::class, 'index'])->middleware('permission:staff.view')->name('staff.index');
        Route::post('staff', [StaffController::class, 'store'])->middleware('permission:staff.create')->name('staff.store');
        Route::get('staff/{staff}', [StaffController::class, 'show'])->middleware('permission:staff.view')->name('staff.show');
        Route::put('staff/{staff}', [StaffController::class, 'update'])->middleware('permission:staff.update')->name('staff.update');
        Route::patch('staff/{staff}/status', [StaffController::class, 'status'])->middleware('permission:staff.deactivate')->name('staff.status');
        Route::post('staff/{staff}/reset-password', [StaffController::class, 'resetPassword'])->middleware('permission:staff.reset_password')->name('staff.reset-password');
        Route::put('staff/{staff}/permissions', [StaffController::class, 'permissions'])->middleware('permission:roles.manage')->name('staff.permissions');

        // 3. Roles, permissions, departments
        Route::get('roles', [RoleController::class, 'index'])->middleware('permission:roles.view')->name('roles.index');
        Route::middleware('permission:roles.manage')->group(function () {
            Route::post('roles', [RoleController::class, 'store'])->name('roles.store');
            Route::put('roles/{role}', [RoleController::class, 'update'])->name('roles.update');
            Route::delete('roles/{role}', [RoleController::class, 'destroy'])->name('roles.destroy');
            Route::put('roles/{role}/permissions', [RoleController::class, 'syncPermissions'])->name('roles.permissions');
        });
        Route::get('permissions', [RoleController::class, 'permissions'])->middleware('permission:roles.view')->name('permissions.index');
        Route::get('departments', [DepartmentController::class, 'index'])->name('departments.index'); // used by many filters
        Route::post('departments', [DepartmentController::class, 'store'])->middleware('permission:departments.manage')->name('departments.store');
        Route::put('departments/{department}', [DepartmentController::class, 'update'])->middleware('permission:departments.manage')->name('departments.update');

        // 4. Patients
        Route::get('patients/barangays', [PatientController::class, 'barangays'])->middleware('permission:patients.view')->name('patients.barangays');
        Route::get('patients', [PatientController::class, 'index'])->middleware('permission:patients.view')->name('patients.index');
        Route::get('patients/{patient}', [PatientController::class, 'show'])->middleware('permission:patients.view_full_profile')->name('patients.show');
        Route::put('patients/{patient}', [PatientController::class, 'update'])->middleware('permission:patients.update')->name('patients.update');
        Route::patch('patients/{patient}/verification', [PatientController::class, 'verification'])->middleware('permission:patients.verify')->name('patients.verification');
        Route::patch('patients/{patient}/account-status', [PatientController::class, 'accountStatus'])->middleware('permission:patients.update')->name('patients.account-status');

        // 5. Healthcare services
        Route::get('services', [ServiceController::class, 'index'])->middleware('permission:services.view')->name('services.index');
        Route::get('services/{service}', [ServiceController::class, 'show'])->middleware('permission:services.view')->name('services.show');
        Route::get('services/{service}/requirements', [ServiceController::class, 'requirements'])->middleware('permission:services.view')->name('services.requirements.index');
        Route::middleware('permission:services.manage')->group(function () {
            Route::post('services', [ServiceController::class, 'store'])->name('services.store');
            Route::put('services/{service}', [ServiceController::class, 'update'])->name('services.update');
            Route::patch('services/{service}/availability', [ServiceController::class, 'availability'])->name('services.availability');
            Route::post('services/{service}/requirements', [ServiceController::class, 'storeRequirement'])->name('services.requirements.store');
            Route::put('services/{service}/requirements/reorder', [ServiceController::class, 'reorderRequirements'])->name('services.requirements.reorder');
            Route::put('services/{service}/requirements/{requirement}', [ServiceController::class, 'updateRequirement'])->name('services.requirements.update');
            Route::delete('services/{service}/requirements/{requirement}', [ServiceController::class, 'destroyRequirement'])->name('services.requirements.destroy');
        });

        // 6. Appointments
        Route::middleware('permission:appointments.view')->group(function () {
            Route::get('appointments/calendar', [AppointmentController::class, 'calendar'])->name('appointments.calendar');
            Route::get('appointments', [AppointmentController::class, 'index'])->name('appointments.index');
            Route::get('appointments/{appointment}', [AppointmentController::class, 'show'])->name('appointments.show');
        });
        Route::patch('appointments/{appointment}/cancel', [AppointmentController::class, 'cancel'])->middleware('permission:appointments.cancel')->name('appointments.cancel');

        // 7. Consultations (no clinical content)
        Route::middleware('permission:consultations.view')->group(function () {
            Route::get('consultations/stats', [ConsultationController::class, 'stats'])->name('consultations.stats');
            Route::get('consultations', [ConsultationController::class, 'index'])->name('consultations.index');
        });

        // 8. Laboratory (never result values)
        Route::middleware('permission:laboratory.view')->group(function () {
            Route::get('laboratory-requests/stats', [LaboratoryController::class, 'stats'])->name('laboratory.stats');
            Route::get('laboratory-requests', [LaboratoryController::class, 'index'])->name('laboratory.index');
        });

        // 9. Programs (confidential programs: aggregates only)
        Route::middleware('permission:programs.view')->group(function () {
            Route::get('programs/summary', [ProgramController::class, 'summary'])->name('programs.summary');
            Route::get('programs/{program}/records', [ProgramController::class, 'records'])->name('programs.records');
            Route::get('programs/{program}/stats', [ProgramController::class, 'stats'])->name('programs.stats');
        });

        // 10. Document applications
        Route::middleware('permission:documents.view')->group(function () {
            Route::get('document-applications/stats', [DocumentApplicationController::class, 'stats'])->name('documents.stats');
            Route::get('document-applications', [DocumentApplicationController::class, 'index'])->name('documents.index');
            Route::get('document-applications/{documentApplication}', [DocumentApplicationController::class, 'show'])->name('documents.show');
        });

        // 11. Reports
        Route::get('reports', [ReportController::class, 'index'])->middleware('permission:reports.generate')->name('reports.index');
        Route::get('reports/{type}', [ReportController::class, 'show'])->middleware('permission:reports.generate')->name('reports.show');
        Route::get('reports/{type}/export', [ReportController::class, 'export'])->middleware('permission:reports.export')->name('reports.export');

        // 12. Notifications
        Route::middleware('permission:announcements.manage')->group(function () {
            Route::apiResource('announcements', AnnouncementController::class);
            Route::patch('announcements/{announcement}/publish', [AnnouncementController::class, 'publish'])->name('announcements.publish');
        });
        Route::middleware('permission:notifications.manage')->group(function () {
            Route::get('notification-templates', [NotificationController::class, 'templates'])->name('notification-templates.index');
            Route::put('notification-templates/{template}', [NotificationController::class, 'updateTemplate'])->name('notification-templates.update');
            Route::get('notifications/logs', [NotificationController::class, 'logs'])->name('notifications.logs');
        });

        // 13. Audit trail (read-only)
        Route::middleware('permission:audit.view')->group(function () {
            Route::get('audit-logs/filters', [AuditController::class, 'filters'])->name('audit-logs.filters');
            Route::get('audit-logs/export', [AuditController::class, 'export'])->middleware('permission:audit.export')->name('audit-logs.export');
            Route::get('audit-logs', [AuditController::class, 'index'])->name('audit-logs.index');
            Route::get('audit-logs/{auditLog}', [AuditController::class, 'show'])->name('audit-logs.show');
            Route::get('login-activities', [AuditController::class, 'loginActivities'])->name('login-activities.index');
        });

        // 14. System configuration
        Route::middleware('permission:settings.manage')->group(function () {
            Route::get('settings', [SettingController::class, 'index'])->name('settings.index');
            Route::post('settings/logo', [SettingController::class, 'uploadLogo'])->name('settings.logo');
            Route::put('settings/{group}', [SettingController::class, 'update'])->name('settings.update');
        });

        // 15. Backups (password re-confirmation inside the controller)
        Route::middleware('permission:backups.manage')->group(function () {
            Route::get('backups', [BackupController::class, 'index'])->name('backups.index');
            Route::post('backups', [BackupController::class, 'store'])->middleware('throttle:5,1')->name('backups.store');
            Route::post('backups/{backup}/download-link', [BackupController::class, 'downloadLink'])->middleware('throttle:10,1')->name('backups.download-link');
            Route::get('backups/{backup}/download', [BackupController::class, 'download'])->middleware('signed')->name('backups.download');
            Route::delete('backups/{backup}', [BackupController::class, 'destroy'])->name('backups.destroy');
        });

        // 16. Feedback
        Route::middleware('permission:feedback.view')->group(function () {
            Route::get('feedback/stats', [FeedbackController::class, 'stats'])->name('feedback.stats');
            Route::get('feedback', [FeedbackController::class, 'index'])->name('feedback.index');
            Route::get('feedback/{feedback}', [FeedbackController::class, 'show'])->name('feedback.show');
            Route::patch('feedback/{feedback}', [FeedbackController::class, 'update'])->middleware('permission:feedback.manage')->name('feedback.update');
        });
    });
});
