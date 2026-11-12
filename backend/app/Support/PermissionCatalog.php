<?php

namespace App\Support;

/**
 * The single source of truth for every permission in HealthUP.
 * Format: "module.action". The seeder creates them and the
 * permission matrix UI groups them by module (the part before the dot).
 */
class PermissionCatalog
{
    /** module => [action => human description] */
    public const PERMISSIONS = [
        'dashboard' => [
            'view' => 'View the admin dashboard',
        ],
        'staff' => [
            'view' => 'View staff accounts',
            'create' => 'Create staff accounts',
            'update' => 'Edit staff accounts',
            'deactivate' => 'Deactivate / reactivate staff accounts',
            'reset_password' => 'Reset staff passwords',
        ],
        'roles' => [
            'view' => 'View roles and permissions',
            'manage' => 'Create, edit and delete roles; assign permissions',
        ],
        'departments' => [
            'manage' => 'Create and edit departments',
        ],
        'patients' => [
            'view' => 'View patient list (masked)',
            'view_full_profile' => 'View full patient profile (audit-logged)',
            'update' => 'Edit patient demographics',
            'verify' => 'Verify or reject patient registrations',
        ],
        'services' => [
            'view' => 'View healthcare services',
            'manage' => 'Manage healthcare services and requirements',
        ],
        'appointments' => [
            'view' => 'View appointments',
            'cancel' => 'Cancel appointments',
        ],
        'consultations' => [
            'view' => 'View consultation records (no clinical content)',
        ],
        'laboratory' => [
            'view' => 'View laboratory requests (no result values)',
        ],
        'programs' => [
            'view' => 'View healthcare program records',
            'view_confidential' => 'View confidential program details (TB, RTI/STI/HIV)',
        ],
        'documents' => [
            'view' => 'View document applications',
        ],
        'reports' => [
            'generate' => 'Generate reports',
            'export' => 'Export reports (PDF, Excel, CSV)',
        ],
        'announcements' => [
            'manage' => 'Manage announcements',
        ],
        'notifications' => [
            'manage' => 'Manage notification templates and view logs',
        ],
        'audit' => [
            'view' => 'View the audit trail and login activity',
            'export' => 'Export the audit trail',
        ],
        'settings' => [
            'manage' => 'Manage system settings',
        ],
        'backups' => [
            'manage' => 'Create, download and delete backups',
        ],
        'feedback' => [
            'view' => 'View feedback',
            'manage' => 'Respond to and resolve feedback',
        ],
    ];

    /**
     * Least privilege: the Super Admin manages the system but does NOT
     * get access to confidential clinical program details.
     */
    public const SUPER_ADMIN_EXCLUDED = ['programs.view_confidential'];

    /** Baseline for the generic staff role; departments add more via direct permissions. */
    public const STAFF_DEFAULT = [
        'patients.view', 'appointments.view', 'consultations.view',
        'laboratory.view', 'programs.view', 'documents.view',
    ];

    /** Roles that ship with the system and cannot be deleted. */
    public const SYSTEM_ROLES = ['super_admin', 'staff', 'citizen'];

    /** @return list<string> every permission name, e.g. "staff.create" */
    public static function all(): array
    {
        $names = [];
        foreach (self::PERMISSIONS as $module => $actions) {
            foreach (array_keys($actions) as $action) {
                $names[] = "{$module}.{$action}";
            }
        }

        return $names;
    }

    public static function describe(string $permission): ?string
    {
        [$module, $action] = explode('.', $permission, 2) + [null, null];

        return self::PERMISSIONS[$module][$action] ?? null;
    }

    /** @return list<string> */
    public static function superAdmin(): array
    {
        return array_values(array_diff(self::all(), self::SUPER_ADMIN_EXCLUDED));
    }
}
