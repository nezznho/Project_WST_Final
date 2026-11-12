<?php

namespace Database\Seeders;

use App\Services\AuditLogger;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class DatabaseSeeder extends Seeder
{
    /**
     * php artisan migrate:fresh --seed
     *
     * Audit logging is switched off while seeding so the audit trail
     * starts clean instead of holding thousands of "created" rows.
     * Set SEED_DEMO_DATA=false to seed only the reference data (production).
     */
    public function run(): void
    {
        AuditLogger::withoutLogging(function () {
            $this->call([
                RolesAndPermissionsSeeder::class,
                DepartmentSeeder::class,
                SystemSettingSeeder::class,
                SuperAdminSeeder::class,
                HealthcareServiceSeeder::class,
            ]);

            if (! filter_var(env('SEED_DEMO_DATA', true), FILTER_VALIDATE_BOOL)) {
                return;
            }

            DB::transaction(fn () => $this->call([
                StaffSeeder::class,
                PatientSeeder::class,
                OperationsSeeder::class,
                CommunicationSeeder::class,
                DemoHistorySeeder::class,
            ]));
        });
    }
}
