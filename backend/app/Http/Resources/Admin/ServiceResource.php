<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\HealthcareService */
class ServiceResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'code' => $this->code,
            'name' => $this->name,
            'description' => $this->description,
            'category' => $this->category,
            'department' => $this->whenLoaded('department', fn () => ['id' => $this->department->id, 'code' => $this->department->code, 'name' => $this->department->name]),
            'is_available' => $this->is_available,
            'requires_appointment' => $this->requires_appointment,
            'fee' => $this->fee !== null ? (float) $this->fee : null,
            'processing_days' => $this->processing_days,
            'operating_days' => $this->operating_days ?? [],
            'slots_per_day' => $this->slots_per_day,
            'requirements_count' => $this->whenCounted('requirements'),
            'requirements' => RequirementResource::collection($this->whenLoaded('requirements')),
            'updated_at' => $this->updated_at?->toIso8601String(),
        ];
    }
}
