<?php

namespace Database\Seeders;

use App\Models\AuditLog;
use App\Models\LoginActivity;
use App\Models\Patient;
use App\Models\User;
use Illuminate\Database\Seeder;

/**
 * A short, realistic audit/login history so the Audit Trail and the
 * dashboard "recent activity" feed are not empty on a fresh install.
 * (Real entries are created automatically from here on.)
 */
class DemoHistorySeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::where('email', config('healthup.super_admin.email'))->first();
        $staff = User::where('user_type', User::TYPE_STAFF)->inRandomOrder()->limit(10)->get();
        $agent = 'Mozilla/5.0 (Windows NT 10.0; Win64; x64) AppleWebKit/537.36 (KHTML, like Gecko) Chrome/141.0 Safari/537.36';

        foreach ($staff as $user) {
            for ($i = 0; $i < 4; $i++) {
                $at = now()->subHours(fake()->numberBetween(1, 24 * 30));
                LoginActivity::create(['user_id' => $user->id, 'email_attempted' => $user->email, 'ip_address' => '192.168.1.'.fake()->numberBetween(10, 60), 'user_agent' => $agent, 'status' => 'success', 'created_at' => $at]);
            }
        }

        // A few failed attempts, including an unknown account
        foreach ([[$staff->first(), 'invalid_credentials'], [$staff->first(), 'invalid_credentials'], [null, 'invalid_credentials'], [$staff->last(), 'account_inactive']] as [$user, $reason]) {
            LoginActivity::create([
                'user_id' => $user?->id, 'email_attempted' => $user?->email ?? 'admin@bongabong.gov.ph',
                'ip_address' => '192.168.1.'.fake()->numberBetween(10, 60), 'user_agent' => $agent,
                'status' => 'failed', 'failure_reason' => $reason, 'created_at' => now()->subHours(fake()->numberBetween(1, 72)),
            ]);
        }

        $patient = Patient::where('registration_status', 'verified')->first();
        $entries = [
            ['login', 'auth', User::class, $admin->id, 'Signed in', null, null, 50],
            ['created', 'users', User::class, $staff[0]->id, 'Created staff account', null, ['position' => $staff[0]->position, 'status' => 'active'], 48],
            ['updated', 'settings', null, null, 'Updated security settings', ['max_login_attempts' => 3], ['max_login_attempts' => 5], 30],
            ['verified', 'patients', Patient::class, $patient->id, 'Verified patient registration', ['registration_status' => 'pending'], ['registration_status' => 'verified'], 26],
            ['viewed', 'patients', Patient::class, $patient->id, 'Viewed full patient profile', null, null, 25],
            ['exported', 'reports', null, null, 'Exported appointments report (xlsx)', null, ['format' => 'xlsx'], 20],
            ['updated', 'services', null, null, 'Updated service availability', ['is_available' => true], ['is_available' => false], 12],
            ['permissions_changed', 'roles', null, null, 'Updated permissions of role "staff"', null, null, 6],
            ['login', 'auth', User::class, $admin->id, 'Signed in', null, null, 2],
        ];

        foreach ($entries as [$action, $module, $type, $id, $description, $old, $new, $hoursAgo]) {
            AuditLog::create([
                'user_id' => $admin->id, 'action' => $action, 'module' => $module,
                'auditable_type' => $type, 'auditable_id' => $id, 'description' => $description,
                'old_values' => $old, 'new_values' => $new,
                'ip_address' => '192.168.1.5', 'user_agent' => $agent, 'created_at' => now()->subHours($hoursAgo),
            ]);
        }
    }
}
