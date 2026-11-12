<?php

namespace Tests\Feature\Admin;

use Illuminate\Foundation\Testing\RefreshDatabase;
use Spatie\Permission\Models\Role;
use Tests\TestCase;

class RolePermissionTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
        $this->actingAs($this->superAdmin());
    }

    public function test_permissions_are_grouped_by_module(): void
    {
        $this->getJson('/api/v1/admin/permissions')->assertOk()
            ->assertJsonFragment(['module' => 'staff'])
            ->assertJsonFragment(['name' => 'patients.view_full_profile']);
    }

    public function test_system_roles_cannot_be_deleted_and_super_admin_permissions_are_locked(): void
    {
        $staff = Role::findByName('staff');
        $super = Role::findByName('super_admin');

        $this->deleteJson("/api/v1/admin/roles/{$staff->id}")->assertUnprocessable();
        $this->putJson("/api/v1/admin/roles/{$super->id}/permissions", ['permissions' => []])->assertUnprocessable();
        $this->assertTrue($super->fresh()->hasPermissionTo('roles.manage'));
    }

    public function test_custom_role_lifecycle_and_audit(): void
    {
        $id = $this->postJson('/api/v1/admin/roles', ['name' => 'Program Coordinator', 'permissions' => ['programs.view']])
            ->assertCreated()->assertJsonPath('data.name', 'program_coordinator')->json('data.id');

        $this->putJson("/api/v1/admin/roles/{$id}/permissions", ['permissions' => ['programs.view', 'documents.view']])
            ->assertOk()->assertJsonPath('data.permissions', ['documents.view', 'programs.view']);

        $this->assertDatabaseHas('audit_logs', ['action' => 'permissions_changed', 'module' => 'roles']);
        $this->deleteJson("/api/v1/admin/roles/{$id}")->assertNoContent();
    }

    public function test_departments_can_be_added_and_deactivated(): void
    {
        $id = $this->postJson('/api/v1/admin/departments', ['code' => 'ehs', 'name' => 'Environmental Health'])
            ->assertCreated()->assertJsonPath('data.code', 'EHS')->json('data.id');

        $this->putJson("/api/v1/admin/departments/{$id}", ['code' => 'EHS', 'name' => 'Environmental Health', 'is_active' => false])
            ->assertOk()->assertJsonPath('data.is_active', false);
    }
}
