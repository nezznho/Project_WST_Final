<?php

namespace App\Http\Resources\Admin;

use App\Support\Mask;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/**
 * Patient row for LISTS: personal data is masked (RA 10173).
 * The full record is only returned by GET /admin/patients/{id}, which is audit-logged.
 *
 * @mixin \App\Models\Patient
 */
class PatientListResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'patient_code' => $this->patient_code,
            'masked_name' => Mask::name($this->first_name, $this->last_name, $this->middle_name),
            'sex' => $this->sex,
            'age' => $this->age,
            'barangay' => $this->barangay,
            'masked_contact' => Mask::phone($this->contact_number),
            'registration_status' => $this->registration_status,
            'has_account' => $this->user_id !== null,
            'registered_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
