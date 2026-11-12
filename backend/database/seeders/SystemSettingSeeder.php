<?php

namespace Database\Seeders;

use App\Models\SystemSetting;
use App\Services\SettingsService;
use Illuminate\Database\Seeder;

/**
 * Default system settings. Placeholder values (address, hours, ...) should be
 * confirmed with MHO Bongabong and edited from System Settings in the UI.
 */
class SystemSettingSeeder extends Seeder
{
    public function run(): void
    {
        $settings = [
            // group, key, value, type, description
            ['general', 'mho_name', 'Municipal Health Office of Bongabong', 'string', 'Office name shown in headers and reports'],
            ['general', 'mho_address', 'Municipal Compound, Poblacion, Bongabong, Oriental Mindoro', 'string', 'Office address'],
            ['general', 'mho_contact', '(043) 000-0000', 'string', 'Office contact number'],
            ['general', 'mho_email', 'mho.bongabong@example.gov.ph', 'string', 'Office email address'],
            ['general', 'logo_path', null, 'image', 'Logo used in the sidebar and PDF reports'],
            ['general', 'office_hours', ['days' => ['mon', 'tue', 'wed', 'thu', 'fri'], 'open' => '08:00', 'close' => '17:00'], 'json', 'Regular office hours'],

            ['security', 'session_timeout_minutes', 120, 'integer', 'Idle minutes before a user is signed out'],
            ['security', 'max_login_attempts', 5, 'integer', 'Failed attempts before the account is locked'],
            ['security', 'lockout_minutes', 15, 'integer', 'How long a locked account stays locked'],
            ['security', 'password_min_length', 8, 'integer', 'Minimum password length'],
            ['security', 'password_require_mixed_case', true, 'boolean', 'Require upper- and lower-case letters'],
            ['security', 'password_require_numbers', true, 'boolean', 'Require at least one number'],
            ['security', 'password_require_symbols', false, 'boolean', 'Require at least one symbol'],

            ['appointments', 'lead_time_days', 1, 'integer', 'Minimum days in advance an online appointment can be booked'],
            ['appointments', 'cancellation_window_hours', 24, 'integer', 'Hours before the schedule when citizens may still cancel'],

            ['maintenance', 'maintenance_mode', false, 'boolean', 'When on, only the Super Admin can sign in'],
            ['maintenance', 'maintenance_message', 'HealthUP is under scheduled maintenance. Please try again later.', 'string', 'Message shown during maintenance'],
        ];

        foreach ($settings as [$group, $key, $value, $type, $description]) {
            SystemSetting::updateOrCreate(
                ['group' => $group, 'key' => $key],
                ['value' => $value, 'type' => $type, 'description' => $description],
            );
        }

        app(SettingsService::class)->flush();
    }
}
