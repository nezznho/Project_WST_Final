<?php

namespace Tests\Feature\Audit;

use App\Models\AuditLog;
use App\Models\Department;
use App\Models\User;
use App\Services\AuditLogger;
use Illuminate\Foundation\Testing\RefreshDatabase;
use LogicException;
use Tests\TestCase;

class AuditLoggingTest extends TestCase
{
    use RefreshDatabase;

    protected function setUp(): void
    {
        parent::setUp();
        $this->seedFoundation();
    }

    public function test_model_changes_are_logged_with_actor_and_old_new_values(): void
    {
        $admin = $this->superAdmin();
        $this->actingAs($admin);

        $department = Department::where('code', 'DEN')->firstOrFail();
        $department->update(['name' => 'Dental Health']);

        $log = AuditLog::where('action', 'updated')->where('module', 'departments')->latest('id')->firstOrFail();

        $this->assertSame($admin->id, $log->user_id);
        $this->assertSame('Dental', $log->old_values['name']);
        $this->assertSame('Dental Health', $log->new_values['name']);
        $this->assertSame($department->id, $log->auditable_id);
        $this->assertNotNull($log->ip_address);
    }

    public function test_sensitive_fields_are_redacted(): void
    {
        $this->actingAs($this->superAdmin());

        $staff = $this->staffUser();
        $staff->update(['password' => 'AnotherPass123']);

        $created = AuditLog::where('action', 'created')->where('auditable_id', $staff->id)->where('module', 'users')->firstOrFail();
        $updated = AuditLog::where('action', 'updated')->where('auditable_id', $staff->id)->where('module', 'users')->firstOrFail();

        $this->assertSame(AuditLogger::REDACTED, $created->new_values['password']);
        $this->assertSame(AuditLogger::REDACTED, $updated->old_values['password']);
        $this->assertSame(AuditLogger::REDACTED, $updated->new_values['password']);
    }

    public function test_redaction_works_on_nested_values(): void
    {
        $redacted = app(AuditLogger::class)->redact(['name' => 'x', 'meta' => ['diagnosis' => 'secret', 'result' => '+']]);

        $this->assertSame('x', $redacted['name']);
        $this->assertSame(AuditLogger::REDACTED, $redacted['meta']['diagnosis']);
        $this->assertSame(AuditLogger::REDACTED, $redacted['meta']['result']);
    }

    public function test_noisy_login_columns_do_not_create_update_logs(): void
    {
        $user = $this->superAdmin();
        $before = AuditLog::count();

        $user->forceFill(['last_login_at' => now(), 'failed_login_attempts' => 2])->save();

        $this->assertSame($before, AuditLog::count());
    }

    public function test_audit_logs_cannot_be_edited_or_deleted(): void
    {
        $log = app(AuditLogger::class)->log('test', 'system', description: 'immutable');

        try {
            $log->update(['description' => 'tampered']);
            $this->fail('Audit log update should have thrown.');
        } catch (LogicException) {
        }

        $this->expectException(LogicException::class);
        $log->delete();
    }

    public function test_logging_can_be_suspended_for_seeding(): void
    {
        $before = AuditLog::count();

        AuditLogger::withoutLogging(fn () => User::factory()->create());

        $this->assertSame($before, AuditLog::count());
    }
}
