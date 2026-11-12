<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use Illuminate\Database\Seeder;
use RuntimeException;

/**
 * The default Super Admin. The password MUST come from .env (SUPER_ADMIN_PASSWORD)
 * so no real credential is ever committed to the repository.
 */
class SuperAdminSeeder extends Seeder
{
    public function run(): void
    {
        $password = config('healthup.super_admin.password');

        if (! $password) {
            throw new RuntimeException('Set SUPER_ADMIN_PASSWORD in backend/.env before seeding.');
        }

        $admin = User::updateOrCreate(
            ['email' => config('healthup.super_admin.email')],
            [
                'first_name' => 'System',
                'last_name' => 'Administrator',
                'username' => config('healthup.super_admin.username'),
                'password' => $password,
                'user_type' => User::TYPE_SUPER_ADMIN,
                'department_id' => Department::where('code', 'REC')->value('id'),
                'position' => 'System Administrator',
                'status' => User::STATUS_ACTIVE,
                'email_verified_at' => now(),
            ],
        );

        $admin->syncRoles(['super_admin']);
    }
}
