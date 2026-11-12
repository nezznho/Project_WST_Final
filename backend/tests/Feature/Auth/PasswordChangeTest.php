<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Hash;
use Tests\TestCase;

class PasswordChangeTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
    }

    public function test_user_flagged_for_password_change_is_blocked_from_admin_routes(): void
    {
        $admin = User::factory()->superAdmin()->mustChangePassword()->create();

        $this->actingAs($admin)->getJson('/api/v1/admin/ping')
            ->assertForbidden()
            ->assertJsonPath('code', 'PASSWORD_CHANGE_REQUIRED');

        // /me still works so the SPA knows to show the change-password screen
        $this->actingAs($admin)->getJson('/api/v1/me')
            ->assertOk()
            ->assertJsonPath('data.must_change_password', true);
    }

    public function test_user_can_change_password_and_flag_is_cleared(): void
    {
        $admin = User::factory()->superAdmin()->mustChangePassword()->create();

        $this->actingAs($admin)->putJson('/api/v1/me/password', [
            'current_password' => 'Password123',
            'password' => 'NewSecret456',
            'password_confirmation' => 'NewSecret456',
        ])->assertOk();

        $admin->refresh();
        $this->assertFalse($admin->must_change_password);
        $this->assertTrue(Hash::check('NewSecret456', $admin->password));
        $this->assertDatabaseHas('audit_logs', ['user_id' => $admin->id, 'action' => 'password_changed']);

        $this->actingAs($admin)->getJson('/api/v1/admin/ping')->assertOk();
    }

    public function test_password_change_requires_correct_current_password_and_policy(): void
    {
        $admin = $this->superAdmin();

        $this->actingAs($admin)->putJson('/api/v1/me/password', [
            'current_password' => 'not-my-password',
            'password' => 'weak',
            'password_confirmation' => 'weak',
        ])->assertUnprocessable()->assertJsonValidationErrors(['current_password', 'password']);
    }
}
