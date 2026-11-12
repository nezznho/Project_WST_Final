<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\AuditLog */
class AuditLogResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'action' => $this->action,
            'module' => $this->module,
            'description' => $this->description,
            'subject_type' => $this->auditable_type ? class_basename($this->auditable_type) : null,
            'subject_id' => $this->auditable_id,
            'user' => $this->whenLoaded('user', fn () => $this->user ? ['id' => $this->user->id, 'name' => $this->user->full_name] : null),
            'ip_address' => $this->ip_address,
            'user_agent' => $this->when($request->routeIs('admin.audit-logs.show'), $this->user_agent),
            'old_values' => $this->when($request->routeIs('admin.audit-logs.show'), $this->old_values),
            'new_values' => $this->when($request->routeIs('admin.audit-logs.show'), $this->new_values),
            'has_changes' => ! empty($this->old_values) || ! empty($this->new_values),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
