<?php

namespace Tests\Feature\Admin;

use App\Models\Consultation;
use App\Models\Department;
use App\Models\DocumentApplication;
use App\Models\HealthcareService;
use App\Models\LaboratoryRequest;
use App\Models\Patient;
use App\Models\ProgramRecord;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Least privilege and RA 10173: masked lists, no clinical content,
 * confidential programs as aggregates only, audited profile views.
 */
class PrivacyTest extends TestCase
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

    public function test_patient_list_is_masked(): void
    {
        Patient::factory()->create(['first_name' => 'Juan', 'middle_name' => 'Santos', 'last_name' => 'Dela Cruz', 'contact_number' => '09171234567']);

        $row = $this->getJson('/api/v1/admin/patients')->assertOk()->json('data.0');

        $this->assertSame('J*** D** S.', $row['masked_name']);
        $this->assertSame('09** *** 4567', $row['masked_contact']);
        $this->assertArrayNotHasKey('first_name', $row);
        $this->assertArrayNotHasKey('philhealth_no', $row);
    }

    public function test_viewing_full_profile_is_audit_logged_and_has_no_clinical_content(): void
    {
        $patient = Patient::factory()->create(['philhealth_no' => '12-345678901-2']);
        Consultation::factory()->create(['patient_id' => $patient->id, 'department_id' => Department::first()->id, 'diagnosis' => 'SECRET-DX']);

        $response = $this->getJson("/api/v1/admin/patients/{$patient->id}")->assertOk()
            ->assertJsonPath('data.philhealth_no', '12-345678901-2');

        $this->assertStringNotContainsString('SECRET-DX', $response->getContent());
        $this->assertDatabaseHas('audit_logs', ['action' => 'viewed', 'module' => 'patients', 'auditable_id' => $patient->id, 'user_id' => $this->admin->id]);
    }

    public function test_full_profile_requires_permission(): void
    {
        $patient = Patient::factory()->create();
        $this->admin->roles->first()->revokePermissionTo('patients.view_full_profile');
        app(\Spatie\Permission\PermissionRegistrar::class)->forgetCachedPermissions();

        $this->getJson("/api/v1/admin/patients/{$patient->id}")->assertForbidden();
    }

    public function test_consultations_never_expose_diagnosis_and_hide_confidential_patients(): void
    {
        $tb = Department::where('code', 'TBD')->first();
        $patient = Patient::factory()->create();
        Consultation::factory()->create(['patient_id' => $patient->id, 'department_id' => $tb->id, 'is_confidential' => true, 'diagnosis' => 'PTB', 'chief_complaint' => 'Cough 3 weeks']);

        $body = $this->getJson('/api/v1/admin/consultations')->assertOk();

        $this->assertStringNotContainsString('PTB', $body->getContent());
        $this->assertStringNotContainsString('Cough 3 weeks', $body->getContent());
        $body->assertJsonPath('data.0.patient_code', null)->assertJsonPath('data.0.label', 'Confidential record');
    }

    public function test_laboratory_endpoints_never_return_result_values(): void
    {
        LaboratoryRequest::factory()->released()->create(['result' => 'HBsAg REACTIVE']);

        $content = $this->getJson('/api/v1/admin/laboratory-requests')->assertOk()->getContent();

        $this->assertStringNotContainsString('REACTIVE', $content);
        $this->assertStringNotContainsString('"result"', $content);
    }

    public function test_confidential_program_records_return_aggregates_only(): void
    {
        ProgramRecord::factory()->count(3)->create(['program' => 'rti_sti_hiv', 'department_id' => Department::where('code', 'RSH')->value('id'), 'is_confidential' => true]);

        $this->getJson('/api/v1/admin/programs/rti_sti_hiv/records')->assertOk()
            ->assertJsonPath('confidential', true)
            ->assertJsonPath('data', [])
            ->assertJsonPath('aggregates.total', 3);

        $this->getJson('/api/v1/admin/programs/rti_sti_hiv/stats')->assertOk()->assertJsonMissingPath('data.by_barangay');
    }

    public function test_medico_legal_documents_hide_file_names_and_applicant(): void
    {
        $service = HealthcareService::factory()->document()->create();
        $doc = DocumentApplication::factory()->create(['document_type' => 'medico_legal', 'applicant_name' => 'Pedro Penduko', 'healthcare_service_id' => $service->id]);
        $doc->files()->create(['file_path' => 'x/injury-photo.jpg', 'original_name' => 'injury-photo.jpg']);

        $content = $this->getJson("/api/v1/admin/document-applications/{$doc->id}")->assertOk()->getContent();

        $this->assertStringNotContainsString('injury-photo', $content);
        $this->assertStringNotContainsString('Pedro', $content);
    }

    public function test_patient_verification_requires_reason_to_reject(): void
    {
        $patient = Patient::factory()->pending()->create();

        $this->patchJson("/api/v1/admin/patients/{$patient->id}/verification", ['status' => 'rejected'])->assertUnprocessable();
        $this->patchJson("/api/v1/admin/patients/{$patient->id}/verification", ['status' => 'verified'])->assertOk();

        $this->assertSame('verified', $patient->fresh()->registration_status);
        $this->assertDatabaseHas('audit_logs', ['action' => 'verified', 'auditable_id' => $patient->id]);
    }
}
