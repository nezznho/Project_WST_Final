<?php

namespace Tests\Feature\Admin;

use App\Models\Department;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Notification;
use Tests\TestCase;

class StaffManagementTest extends TestCase
{
    use RefreshDatabase;

    private User $admin;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
        $this->admin = $this->superAdmin();
        $this->actingAs($this->admin);
    }

    /** Body for PUT (no password fields). */
    private function updatePayload(User $user, array $overrides = []): array
    {
        return array_diff_key($this->payload(array_merge(['email' => $user->email, 'username' => $user->username], $overrides)), ['password_mode' => 1]);
    }

    private function payload(array $overrides = []): array
    {
        return array_merge([
            'first_name' => 'Ana', 'last_name' => 'Santos', 'email' => 'ana@healthup.local', 'username' => 'asantos',
            'department_id' => Department::where('code', 'OPD')->value('id'), 'position' => 'Nurse I', 'role' => 'staff',
            'password_mode' => 'invite',
        ], $overrides);
    }

    public function test_super_admin_can_create_staff_with_emailed_invite(): void
    {
        Notification::fake();

        $response = $this->postJson('/api/v1/admin/staff', $this->payload())->assertCreated()
            ->assertJsonPath('data.role', 'staff')
            ->assertJsonPath('data.must_change_password', true);

        $this->assertNotEmpty($response->json('meta.temporary_password'));
        $user = User::where('email', 'ana@healthup.local')->firstOrFail();
        $this->assertTrue($user->hasRole('staff'));
        $this->assertDatabaseHas('audit_logs', ['action' => 'created', 'module' => 'users', 'auditable_id' => $user->id]);
        $this->assertDatabaseHas('notification_logs', ['user_id' => $user->id, 'channel' => 'email', 'status' => 'sent']);
    }

    public function test_staff_validation_rejects_duplicates_and_bad_phone(): void
    {
        $this->postJson('/api/v1/admin/staff', $this->payload(['email' => $this->admin->email, 'contact_number' => '12345']))
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['email', 'contact_number']);
    }

    public function test_staff_list_supports_filters_and_search(): void
    {
        $opd = Department::where('code', 'OPD')->value('id');
        $this->staffUser(['department_id' => $opd, 'first_name' => 'Zenaida']);
        $this->staffUser(['department_id' => Department::where('code', 'LAB')->value('id')]);

        $this->getJson("/api/v1/admin/staff?department_id={$opd}&search=Zenaida&role=staff")
            ->assertOk()
            ->assertJsonCount(1, 'data')
            ->assertJsonPath('data.0.first_name', 'Zenaida');
    }

    public function test_super_admin_cannot_deactivate_own_account(): void
    {
        $this->patchJson("/api/v1/admin/staff/{$this->admin->id}/status", ['status' => 'inactive'])->assertForbidden();
        $this->assertSame('active', $this->admin->fresh()->status);
    }

    public function test_last_active_super_admin_cannot_be_deactivated(): void
    {
        // A second admin acts on the first while the first is the only *other* active one
        $other = $this->superAdmin();
        $this->admin->update(['status' => User::STATUS_INACTIVE]);
        $this->actingAs($other);

        // $other is now the last active Super Admin; a third (inactive) admin tries nothing; $other cannot deactivate themself
        $this->patchJson("/api/v1/admin/staff/{$other->id}/status", ['status' => 'inactive'])->assertForbidden();

        // Re-activate the first admin, then deactivating $other from the first admin works (2 active)
        $this->admin->update(['status' => User::STATUS_ACTIVE]);
        $this->actingAs($this->admin);
        $this->patchJson("/api/v1/admin/staff/{$other->id}/status", ['status' => 'inactive'])->assertOk();

        // Now the first admin is the last one; demoting them is blocked even by policy
        $this->putJson("/api/v1/admin/staff/{$this->admin->id}", $this->updatePayload($this->admin, ['role' => 'staff']))
            ->assertForbidden();
        $this->assertTrue($this->admin->fresh()->hasRole('super_admin'));
    }

    public function test_super_admin_cannot_remove_own_super_admin_role_even_with_other_admins(): void
    {
        $this->superAdmin(); // another active admin exists

        $this->putJson("/api/v1/admin/staff/{$this->admin->id}", $this->updatePayload($this->admin, ['role' => 'staff']))->assertForbidden()->assertJsonPath('message', 'You cannot remove your own Super Admin role.');
    }

    public function test_deactivating_staff_is_logged_and_reactivation_unlocks(): void
    {
        $staff = $this->staffUser();
        $staff->forceFill(['failed_login_attempts' => 5, 'locked_until' => now()->addHour()])->save();

        $this->patchJson("/api/v1/admin/staff/{$staff->id}/status", ['status' => 'suspended', 'reason' => 'Investigation'])->assertOk();
        $this->assertDatabaseHas('audit_logs', ['action' => 'deactivated', 'auditable_id' => $staff->id]);

        $this->patchJson("/api/v1/admin/staff/{$staff->id}/status", ['status' => 'active'])->assertOk();
        $this->assertFalse($staff->fresh()->isLocked());
    }

    public function test_reset_password_forces_change_and_returns_temporary_password(): void
    {
        Notification::fake();
        $staff = $this->staffUser();

        $temp = $this->postJson("/api/v1/admin/staff/{$staff->id}/reset-password", ['send_email' => false])
            ->assertOk()->json('temporary_password');

        $this->assertTrue($staff->fresh()->must_change_password);
        $this->postJson('/logout');
        $this->postJson('/login', ['login' => $staff->email, 'password' => $temp])->assertOk()->assertJsonPath('data.must_change_password', true);
    }

    public function test_super_admin_cannot_receive_confidential_program_permission(): void
    {
        $other = $this->superAdmin();
        $this->putJson("/api/v1/admin/staff/{$other->id}/permissions", ['permissions' => ['programs.view_confidential']])
            ->assertUnprocessable()->assertJsonValidationErrors('permissions');

        $staff = $this->staffUser();
        $this->putJson("/api/v1/admin/staff/{$staff->id}/permissions", ['permissions' => ['programs.view_confidential']])->assertOk();
        $this->assertTrue($staff->fresh()->hasPermissionTo('programs.view_confidential'));
    }
}
