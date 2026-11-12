<?php

namespace App\Services\Admin;

use App\Models\Patient;
use App\Models\User;
use App\Services\AuditLogger;
use App\Support\Domain;
use Illuminate\Validation\ValidationException;

class PatientService
{
    public function __construct(private readonly AuditLogger $audit) {}

    /**
     * Counts and dates of the patient's services, WITHOUT clinical content.
     * Confidential records (TB, RTI/STI/HIV, medico-legal) are left out entirely
     * so the profile doesn't reveal enrollment in a confidential program.
     */
    public function serviceSummary(Patient $patient): array
    {
        $appointments = $patient->appointments()->with('service:id,name')->latest('scheduled_date')->get();
        $consultations = $patient->consultations()->where('is_confidential', false)->with('department:id,name')->latest('consultation_date')->get(['id', 'patient_id', 'department_id', 'consultation_date', 'status']);
        $labs = $patient->laboratoryRequests()->latest()->get(['id', 'patient_id', 'reference_no', 'test_type', 'status', 'created_at', 'released_at']);
        $programs = $patient->programRecords()->whereNotIn('program', Domain::CONFIDENTIAL_PROGRAMS)->latest('enrolled_at')->get(['id', 'patient_id', 'program', 'status', 'enrolled_at', 'next_follow_up']);
        $documents = $patient->documentApplications()->where('document_type', '!=', 'medico_legal')->latest('submitted_at')->get(['id', 'applicant_patient_id', 'reference_no', 'document_type', 'status', 'submitted_at', 'released_at']);

        return [
            'appointments' => [
                'total' => $appointments->count(),
                'completed' => $appointments->where('status', 'completed')->count(),
                'upcoming' => $appointments->filter(fn ($a) => $a->scheduled_date->isFuture() && in_array($a->status, ['pending', 'approved', 'rescheduled'], true))->count(),
                'last_date' => $appointments->first()?->scheduled_date?->toDateString(),
                'recent' => $appointments->take(10)->map(fn ($a) => [
                    'id' => $a->id, 'reference_no' => $a->reference_no, 'service' => $a->service?->name,
                    'date' => $a->scheduled_date->toDateString(), 'status' => $a->status,
                ])->values(),
            ],
            'consultations' => [
                'total' => $consultations->count(),
                'last_date' => $consultations->first()?->consultation_date?->toIso8601String(),
                'recent' => $consultations->take(10)->map(fn ($c) => [
                    'id' => $c->id, 'department' => $c->department?->name,
                    'date' => $c->consultation_date->toIso8601String(), 'status' => $c->status,
                ])->values(),
            ],
            'laboratory_requests' => [
                'total' => $labs->count(),
                'pending' => $labs->where('status', '!=', 'released')->count(),
                'last_date' => $labs->first()?->created_at?->toIso8601String(),
                'recent' => $labs->take(10)->map(fn ($l) => [
                    'id' => $l->id, 'reference_no' => $l->reference_no, 'test_type' => $l->test_type,
                    'status' => $l->status, 'requested_at' => $l->created_at->toIso8601String(),
                    'released_at' => $l->released_at?->toIso8601String(),
                ])->values(),
            ],
            'program_enrollments' => [
                'total' => $programs->count(),
                'active' => $programs->where('status', 'active')->count(),
                'items' => $programs->map(fn ($p) => [
                    'id' => $p->id, 'program' => $p->program, 'label' => Domain::programLabel($p->program),
                    'status' => $p->status, 'enrolled_at' => $p->enrolled_at->toDateString(),
                    'next_follow_up' => $p->next_follow_up?->toDateString(),
                ])->values(),
            ],
            'document_applications' => [
                'total' => $documents->count(),
                'last_date' => $documents->first()?->submitted_at?->toIso8601String(),
                'recent' => $documents->take(10)->map(fn ($d) => [
                    'id' => $d->id, 'reference_no' => $d->reference_no, 'document_type' => $d->document_type,
                    'label' => Domain::documentLabel($d->document_type), 'status' => $d->status,
                    'submitted_at' => $d->submitted_at->toIso8601String(),
                ])->values(),
            ],
            'confidential_note' => 'Confidential records (TB-DOTS, RTI/STI/HIV-AIDS, medico-legal) are not shown in admin views.',
        ];
    }

    public function verify(Patient $patient, string $status, ?string $remarks): Patient
    {
        $old = $patient->registration_status;

        $patient->update([
            'registration_status' => $status,
            'verification_remarks' => $remarks,
            'verified_at' => $status === 'verified' ? now() : null,
        ]);

        $this->audit->log($status === 'verified' ? 'verified' : 'rejected', 'patients', $patient,
            ['registration_status' => $old], ['registration_status' => $status, 'remarks' => $remarks],
            ucfirst($status)." registration of {$patient->patient_code}");

        return $patient;
    }

    public function changeAccountStatus(Patient $patient, string $status): User
    {
        $account = $patient->user;
        if (! $account) {
            throw ValidationException::withMessages(['status' => 'This patient has no linked citizen account.']);
        }

        $old = $account->status;
        $account->forceFill(['status' => $status])->save();

        $this->audit->log('account_status_changed', 'patients', $patient, ['account_status' => $old], ['account_status' => $status],
            "Set citizen account of {$patient->patient_code} to {$status}");

        return $account;
    }
}
