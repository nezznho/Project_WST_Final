<?php

namespace App\Http\Resources\Admin;

use App\Support\Mask;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\Appointment */
class AppointmentResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        $detail = $request->routeIs('admin.appointments.show', 'admin.appointments.cancel');

        return [
            'id' => $this->id,
            'reference_no' => $this->reference_no,
            'patient' => $this->whenLoaded('patient', fn () => [
                'id' => $this->patient->id,
                'patient_code' => $this->patient->patient_code,
                'masked_name' => Mask::name($this->patient->first_name, $this->patient->last_name, $this->patient->middle_name),
            ]),
            'service' => $this->whenLoaded('service', fn () => [
                'id' => $this->service->id,
                'name' => $this->service->name,
                'category' => $this->service->category,
                'department' => $this->service->relationLoaded('department') ? $this->service->department?->name : null,
            ]),
            'assigned_staff' => $this->whenLoaded('assignedStaff', fn () => $this->assignedStaff ? ['id' => $this->assignedStaff->id, 'name' => $this->assignedStaff->full_name] : null),
            'scheduled_date' => $this->scheduled_date?->toDateString(),
            'scheduled_time' => $this->scheduled_time ? substr($this->scheduled_time, 0, 5) : null,
            'status' => $this->status,
            'source' => $this->source,
            'remarks' => $this->when($detail, $this->remarks),
            'cancellation_reason' => $this->cancellation_reason,
            'cancelled_at' => $this->cancelled_at?->toIso8601String(),
            'cancelled_by' => $this->when($detail, fn () => $this->cancelledBy?->full_name),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
