<?php

namespace Tests\Feature\Auth;

use App\Models\LoginActivity;
use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class AuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
    }

    public function test_super_admin_can_log_in_with_email_or_username(): void
    {
        $admin = $this->superAdmin(['email' => 'admin@healthup.local', 'username' => 'superadmin']);

        $this->postJson('/login', ['login' => 'admin@healthup.local', 'password' => 'Password123'])
            ->assertOk()
            ->assertJsonPath('data.email', 'admin@healthup.local')
            ->assertJsonPath('data.roles.0', 'super_admin');

        $this->assertAuthenticatedAs($admin);
        $this->postJson('/logout')->assertNoContent();

        $this->postJson('/login', ['login' => 'superadmin', 'password' => 'Password123'])->assertOk();
    }

    public function test_login_records_success_activity_and_audit_log(): void
    {
        $admin = $this->superAdmin();

        $this->postJson('/login', ['login' => $admin->email, 'password' => 'Password123'])->assertOk();

        $this->assertDatabaseHas('login_activities', ['user_id' => $admin->id, 'status' => 'success']);
        $this->assertDatabaseHas('audit_logs', ['user_id' => $admin->id, 'action' => 'login', 'module' => 'auth']);
        $this->assertNotNull($admin->fresh()->last_login_at);
    }

    public function test_wrong_password_is_rejected_and_logged(): void
    {
        $admin = $this->superAdmin();

        $this->postJson('/login', ['login' => $admin->email, 'password' => 'wrong-password'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors('login');

        $this->assertGuest();
        $this->assertDatabaseHas('login_activities', [
            'user_id' => $admin->id, 'status' => 'failed', 'failure_reason' => 'invalid_credentials',
        ]);
        $this->assertSame(1, $admin->fresh()->failed_login_attempts);
    }

    public function test_unknown_account_gets_the_same_generic_error(): void
    {
        $this->postJson('/login', ['login' => 'nobody@example.com', 'password' => 'whatever'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.login.0', 'These credentials do not match our records.');

        $this->assertDatabaseHas('login_activities', ['user_id' => null, 'email_attempted' => 'nobody@example.com', 'status' => 'failed']);
    }

    public function test_account_locks_after_max_failed_attempts_from_settings(): void
    {
        app(SettingsService::class)->update('security', ['max_login_attempts' => 3]);
        $admin = $this->superAdmin();

        for ($i = 0; $i < 3; $i++) {
            $this->postJson('/login', ['login' => $admin->email, 'password' => 'wrong'])->assertUnprocessable();
        }

        $this->assertTrue($admin->fresh()->isLocked());

        // Even the correct password is refused while locked
        $this->postJson('/login', ['login' => $admin->email, 'password' => 'Password123'])
            ->assertUnprocessable()
            ->assertJsonPath('errors.login.0', fn ($msg) => str_contains($msg, 'temporarily locked'));

        $this->assertGuest();
        $this->assertDatabaseHas('audit_logs', ['user_id' => $admin->id, 'action' => 'locked']);
    }

    public function test_inactive_account_cannot_log_in(): void
    {
        $user = User::factory()->superAdmin()->inactive()->create();

        $this->postJson('/login', ['login' => $user->email, 'password' => 'Password123'])
            ->assertUnprocessable();

        $this->assertGuest();
        $this->assertDatabaseHas('login_activities', ['user_id' => $user->id, 'failure_reason' => 'account_inactive']);
    }

    public function test_login_is_rate_limited(): void
    {
        for ($i = 0; $i < 5; $i++) {
            $this->postJson('/login', ['login' => 'someone@example.com', 'password' => 'x']);
        }

        $this->postJson('/login', ['login' => 'someone@example.com', 'password' => 'x'])->assertStatus(429);
    }

    public function test_me_returns_user_roles_and_permissions(): void
    {
        $admin = $this->superAdmin();

        $this->actingAs($admin)->getJson('/api/v1/me')
            ->assertOk()
            ->assertJsonPath('data.id', $admin->id)
            ->assertJsonPath('data.roles', ['super_admin'])
            ->assertJsonFragment(['staff.create'])
            // Least privilege: Super Admin does not get confidential program access
            ->assertJsonMissing(['programs.view_confidential']);
    }

    public function test_guest_cannot_access_me(): void
    {
        $this->getJson('/api/v1/me')->assertUnauthorized();
    }

    public function test_logout_is_recorded(): void
    {
        $admin = $this->superAdmin();

        $this->postJson('/login', ['login' => $admin->email, 'password' => 'Password123'])->assertOk();
        $this->postJson('/logout')->assertNoContent();

        $this->assertGuest();
        $this->assertDatabaseHas('login_activities', ['user_id' => $admin->id, 'status' => LoginActivity::STATUS_LOGOUT]);
        $this->assertDatabaseHas('audit_logs', ['user_id' => $admin->id, 'action' => 'logout']);
    }
}
