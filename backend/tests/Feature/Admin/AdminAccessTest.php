<?php

namespace Tests\Feature\Admin;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Role-based access: only users with the super_admin role may use /api/v1/admin/*.
 */
class AdminAccessTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
    }

    public function test_guest_gets_401_on_admin_routes(): void
    {
        $this->getJson('/api/v1/admin/ping')->assertUnauthorized();
    }

    public function test_staff_user_gets_403_on_admin_routes(): void
    {
        $this->actingAs($this->staffUser())->getJson('/api/v1/admin/ping')->assertForbidden();
    }

    public function test_citizen_user_gets_403_on_admin_routes(): void
    {
        $citizen = User::factory()->citizen()->create();

        $this->actingAs($citizen)->getJson('/api/v1/admin/ping')->assertForbidden();
    }

    public function test_super_admin_can_access_admin_routes(): void
    {
        $this->actingAs($this->superAdmin())->getJson('/api/v1/admin/ping')
            ->assertOk()
            ->assertJsonPath('message', 'pong');
    }

    public function test_deactivated_user_is_rejected_even_with_an_existing_session(): void
    {
        $admin = $this->superAdmin();
        $admin->update(['status' => User::STATUS_INACTIVE]);

        $this->actingAs($admin)->getJson('/api/v1/admin/ping')->assertUnauthorized();
    }
}
