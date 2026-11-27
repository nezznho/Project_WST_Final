<?php

namespace Tests\Feature\Auth;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\PersonalAccessToken;
use Tests\TestCase;

/**
 * Bearer-token endpoints under /api/v1/auth (used from Postman and other API clients).
 */
class TokenAuthenticationTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
    }

    private function registerPayload(array $overrides = []): array
    {
        return array_merge([
            'first_name' => 'Zen',
            'last_name' => 'Cruz',
            'email' => 'zen@gmail.com',
            'password' => 'Secret1234',
            'password_confirmation' => 'Secret1234',
        ], $overrides);
    }

    public function test_register_creates_a_citizen_account_and_returns_a_token(): void
    {
        $response = $this->postJson('/api/v1/auth/register', $this->registerPayload())
            ->assertCreated()
            ->assertJsonPath('message', 'Registered successfully')
            ->assertJsonPath('data.token_type', 'Bearer')
            ->assertJsonPath('data.user.email', 'zen@gmail.com')
            ->assertJsonPath('data.user.user_type', 'citizen')
            ->assertJsonPath('data.user.roles.0', 'citizen');

        $this->assertNotEmpty($response->json('data.access_token'));
        $user = User::where('email', 'zen@gmail.com')->firstOrFail();
        $this->assertFalse($user->hasRole('super_admin'));
        $this->assertDatabaseHas('audit_logs', ['action' => 'registered', 'user_id' => $user->id]);
    }

    public function test_register_validates_input(): void
    {
        $this->superAdmin(['email' => 'taken@healthup.local']);

        $this->postJson('/api/v1/auth/register', ['email' => 'zen@gmail.com'])
            ->assertUnprocessable()
            ->assertJsonValidationErrors(['first_name', 'last_name', 'password']);

        $this->postJson('/api/v1/auth/register', $this->registerPayload([
            'email' => 'taken@healthup.local',
            'password_confirmation' => 'Different123',
        ]))->assertUnprocessable()->assertJsonValidationErrors(['email', 'password']);
    }

    public function test_register_cannot_choose_a_role_or_user_type(): void
    {
        $this->postJson('/api/v1/auth/register', $this->registerPayload([
            'user_type' => 'super_admin', 'role' => 'super_admin', 'status' => 'active',
        ]))->assertCreated()->assertJsonPath('data.user.user_type', 'citizen');

        $this->assertFalse(User::where('email', 'zen@gmail.com')->firstOrFail()->hasRole('super_admin'));
    }

    public function test_login_me_refresh_and_logout_with_a_bearer_token(): void
    {
        $admin = $this->superAdmin(['email' => 'admin@healthup.local', 'username' => 'superadmin']);

        $token = $this->postJson('/api/v1/auth/login', ['login' => 'superadmin', 'password' => 'Password123'])
            ->assertOk()
            ->assertJsonPath('data.user.roles.0', 'super_admin')
            ->json('data.access_token');

        $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk()->assertJsonPath('data.email', $admin->email);
        $this->withToken($token)->getJson('/api/v1/admin/dashboard/summary')->assertOk();

        $this->app['auth']->forgetGuards(); // each real request starts fresh; tests reuse the app
        $newToken = $this->withToken($token)->postJson('/api/v1/auth/refresh')->assertOk()->json('data.access_token');
        $this->assertNotSame($token, $newToken);
        $this->assertNull(PersonalAccessToken::findToken($token), 'the old token is revoked');

        $this->app['auth']->forgetGuards();
        $this->withToken($newToken)->postJson('/api/v1/auth/logout')->assertOk()->assertJsonPath('message', 'Successfully logged out');
        $this->assertSame(0, PersonalAccessToken::count());
    }

    public function test_token_login_uses_the_same_checks_as_the_spa_login(): void
    {
        $admin = $this->superAdmin();

        $this->postJson('/api/v1/auth/login', ['login' => $admin->email, 'password' => 'wrong'])
            ->assertUnprocessable()->assertJsonValidationErrors('login');
        $this->assertSame(1, $admin->fresh()->failed_login_attempts);

        $admin->update(['status' => User::STATUS_INACTIVE]);
        $this->postJson('/api/v1/auth/login', ['login' => $admin->email, 'password' => 'Password123'])
            ->assertUnprocessable();
    }

    public function test_registered_citizen_cannot_use_admin_endpoints(): void
    {
        $token = $this->postJson('/api/v1/auth/register', $this->registerPayload())->json('data.access_token');

        $this->withToken($token)->getJson('/api/v1/auth/me')->assertOk();
        $this->withToken($token)->getJson('/api/v1/admin/dashboard/summary')->assertForbidden();
        $this->withToken($token)->getJson('/api/v1/admin/patients')->assertForbidden();
    }

    public function test_protected_token_routes_require_a_token(): void
    {
        $this->getJson('/api/v1/auth/me')->assertUnauthorized();
        $this->postJson('/api/v1/auth/logout')->assertUnauthorized();
    }
}
