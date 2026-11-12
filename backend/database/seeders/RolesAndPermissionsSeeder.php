<?php

namespace Database\Seeders;

use App\Support\PermissionCatalog;
use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Creates every permission from PermissionCatalog and the three system roles.
 * Safe to re-run: it uses firstOrCreate / syncPermissions.
 */
class RolesAndPermissionsSeeder extends Seeder
{
    public function run(): void
    {
        app(PermissionRegistrar::class)->forgetCachedPermissions();

        foreach (PermissionCatalog::all() as $name) {
            Permission::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
        }

        $roles = [
            'super_admin' => ['System administrator of HealthUP', PermissionCatalog::superAdmin()],
            'staff' => ['MHO personnel; department permissions are added per account', PermissionCatalog::STAFF_DEFAULT],
            'citizen' => ['Patient / citizen portal account', []], // permissions added with the citizen portal
        ];

        foreach ($roles as $name => [$description, $permissions]) {
            $role = Role::firstOrCreate(['name' => $name, 'guard_name' => 'web']);
            $role->forceFill(['description' => $description, 'is_system' => true])->save();
            $role->syncPermissions($permissions);
        }

        app(PermissionRegistrar::class)->forgetCachedPermissions();
    }
}
