<?php

namespace App\Http\Resources\Admin;

use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\JsonResource;

/** @mixin \App\Models\User */
class StaffResource extends JsonResource
{
    public function toArray(Request $request): array
    {
        return [
            'id' => $this->id,
            'first_name' => $this->first_name,
            'middle_name' => $this->middle_name,
            'last_name' => $this->last_name,
            'suffix' => $this->suffix,
            'full_name' => $this->full_name,
            'email' => $this->email,
            'username' => $this->username,
            'contact_number' => $this->contact_number,
            'user_type' => $this->user_type,
            'department' => $this->whenLoaded('department', fn () => $this->department
                ? ['id' => $this->department->id, 'code' => $this->department->code, 'name' => $this->department->name]
                : null),
            'position' => $this->position,
            'employee_id' => $this->employee_id,
            'status' => $this->status,
            'is_locked' => $this->isLocked(),
            'must_change_password' => $this->must_change_password,
            'role' => $this->whenLoaded('roles', fn () => $this->roles->first()?->name),
            'direct_permissions' => $this->whenLoaded('permissions', fn () => $this->permissions->pluck('name')->sort()->values()),
            'effective_permissions' => $this->when($request->routeIs('admin.staff.show'), fn () => $this->getAllPermissions()->pluck('name')->sort()->values()),
            'is_self' => $request->user()?->id === $this->id,
            'last_login_at' => $this->last_login_at?->toIso8601String(),
            'created_at' => $this->created_at?->toIso8601String(),
        ];
    }
}
