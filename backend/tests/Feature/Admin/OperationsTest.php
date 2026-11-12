<?php

namespace Tests\Feature\Admin;

use App\Jobs\RunBackup;
use App\Models\Appointment;
use App\Models\Backup;
use App\Models\HealthcareService;
use App\Models\User;
use App\Services\SettingsService;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Illuminate\Support\Facades\Queue;
use Tests\TestCase;

class OperationsTest extends TestCase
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

    public function test_cancelling_an_appointment_requires_a_reason_and_is_logged(): void
    {
        $appointment = Appointment::factory()->create(['status' => 'approved']);

        $this->patchJson("/api/v1/admin/appointments/{$appointment->id}/cancel", ['reason' => ''])->assertUnprocessable();
        $this->patchJson("/api/v1/admin/appointments/{$appointment->id}/cancel", ['reason' => 'Doctor on emergency leave'])
            ->assertOk()->assertJsonPath('data.status', 'cancelled');

        $this->assertDatabaseHas('audit_logs', ['action' => 'cancelled', 'module' => 'appointments', 'auditable_id' => $appointment->id]);
        $this->patchJson("/api/v1/admin/appointments/{$appointment->id}/cancel", ['reason' => 'Again please'])->assertUnprocessable();
    }

    public function test_service_requirements_can_be_reordered(): void
    {
        $service = HealthcareService::factory()->create();
        $a = $service->requirements()->create(['name' => 'A', 'sort_order' => 1]);
        $b = $service->requirements()->create(['name' => 'B', 'sort_order' => 2]);

        $this->putJson("/api/v1/admin/services/{$service->id}/requirements/reorder", ['ids' => [$b->id, $a->id]])
            ->assertOk()->assertJsonPath('data.0.name', 'B');

        $this->putJson("/api/v1/admin/services/{$service->id}/requirements/reorder", ['ids' => [$b->id]])->assertUnprocessable();
    }

    public function test_settings_update_busts_cache_and_is_audited(): void
    {
        $settings = app(SettingsService::class);
        $this->assertSame(5, $settings->get('security.max_login_attempts'));

        $this->putJson('/api/v1/admin/settings/security', [
            'session_timeout_minutes' => 60, 'max_login_attempts' => 4, 'lockout_minutes' => 10, 'password_min_length' => 10,
            'password_require_mixed_case' => true, 'password_require_numbers' => true, 'password_require_symbols' => true,
        ])->assertOk();

        $this->assertSame(4, $settings->get('security.max_login_attempts'));
        $this->assertDatabaseHas('audit_logs', ['action' => 'updated', 'module' => 'settings']);
        $this->putJson('/api/v1/admin/settings/security', ['max_login_attempts' => 1])->assertUnprocessable();
    }

    public function test_maintenance_mode_blocks_staff_but_not_super_admin(): void
    {
        app(SettingsService::class)->update('maintenance', ['maintenance_mode' => true]);
        $staff = $this->staffUser();
        $this->postJson('/logout');

        $this->postJson('/login', ['login' => $staff->email, 'password' => 'Password123'])->assertUnprocessable();
        $this->postJson('/login', ['login' => $this->admin->email, 'password' => 'Password123'])->assertOk();
    }

    public function test_backups_require_password_confirmation(): void
    {
        Queue::fake();

        $this->postJson('/api/v1/admin/backups', ['password' => 'wrong'])->assertUnprocessable()->assertJsonValidationErrors('password');
        $this->postJson('/api/v1/admin/backups', ['password' => 'Password123'])->assertStatus(202);

        Queue::assertPushed(RunBackup::class);
        $this->assertDatabaseHas('backups', ['status' => 'running', 'created_by' => $this->admin->id]);
    }

    public function test_backup_download_needs_password_and_a_valid_signature(): void
    {
        $backup = Backup::create(['file_name' => 'healthup-backups/x.zip', 'disk' => 'local', 'status' => 'success', 'type' => 'manual']);

        $this->postJson("/api/v1/admin/backups/{$backup->id}/download-link", ['password' => 'nope'])->assertUnprocessable();
        $url = $this->postJson("/api/v1/admin/backups/{$backup->id}/download-link", ['password' => 'Password123'])->assertOk()->json('data.url');

        $this->assertStringContainsString('signature=', $url);
        $this->getJson("/api/v1/admin/backups/{$backup->id}/download")->assertForbidden(); // unsigned
    }

    public function test_report_export_is_audit_logged(): void
    {
        $this->get('/api/v1/admin/reports/appointments/export?format=csv')->assertOk();
        $this->assertDatabaseHas('audit_logs', ['action' => 'exported', 'module' => 'reports']);
    }

    public function test_audit_logs_have_no_write_endpoints(): void
    {
        $log = \App\Models\AuditLog::first() ?? app(\App\Services\AuditLogger::class)->log('test', 'system');

        $this->putJson("/api/v1/admin/audit-logs/{$log->id}", [])->assertStatus(405);
        $this->deleteJson("/api/v1/admin/audit-logs/{$log->id}")->assertStatus(405);
    }
}
