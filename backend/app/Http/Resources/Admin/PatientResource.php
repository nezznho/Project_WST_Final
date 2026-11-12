<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Full patient profile (demographics + linked account + service summary).
 * Contains NO clinical content. Viewing it is audit-logged by the controller.
 *
 * @mixin \App\Models\Patient
 */
class PatientResource extends JsonResource
{
    public function __construct($resource, private readonly ?array $serviceSummary = null)
    {
        parent::__construct($resource);
    }

    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'patient_code' => $this->patient_code,
            'first_name' => $this->first_name,
            'middle_name' => $this->middle_name,
            'last_name' => $this->last_name,
            'suffix' => $this->suffix,
            'full_name' => $this->full_name,
            'sex' => $this->sex,
            'birthdate' => $this->birthdate?->toDateString(),
            'age' => $this->age,
            'civil_status' => $this->civil_status,
            'contact_number' => $this->contact_number,
            'email' => $this->email,
            'barangay' => $this->barangay,
            'purok_street' => $this->purok_street,
            'philhealth_no' => $this->philhealth_no,
            'registration_status' => $this->registration_status,
            'verification_remarks' => $this->verification_remarks,
            'verified_at' => $this->verified_at?->toIso8601String(),
            'registered_by' => $this->whenLoaded('registeredBy', fn () => $this->registeredBy?->full_name),
            'registered_at' => $this->created_at?->toIso8601String(),
            'account' => $this->whenLoaded('user', fn () => $this->user ? [
                'id' => $this->user->id,
                'username' => $this->user->username,
                'email' => $this->user->email,
                'status' => $this->user->status,
                'last_login_at' => $this->user->last_login_at?->toIso8601String(),
                'created_at' => $this->user->created_at?->toIso8601String(),
            ] : null),
            'service_summary' => $this->when($this->serviceSummary !== null, $this->serviceSummary),
        ];
    }
}
