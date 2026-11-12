<?php

namespace Tests;

use App\Models\User;
use Database\Seeders\DepartmentSeeder;
use Database\Seeders\RolesAndPermissionsSeeder;
use Database\Seeders\SystemSettingSeeder;
use Illuminate\Foundation\Testing\TestCase as BaseTestCase;

abstract class TestCase extends BaseTestCase
{
    /** Seed the minimum reference data every feature test needs. */
    protected function seedFoundation(): void
    {
        $this->seed([RolesAndPermissionsSeeder::class, DepartmentSeeder::class, SystemSettingSeeder::class]);
    }

    protected function superAdmin(array $attributes = []): User
    {
        return User::factory()->superAdmin()->create($attributes);
    }

    protected function staffUser(array $attributes = []): User
    {
        return User::factory()->staff()->create($attributes);
    }
}
