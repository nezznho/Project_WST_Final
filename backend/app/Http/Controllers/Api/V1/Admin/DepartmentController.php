<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Department;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

/**
 * Departments are database-driven so the MHO can add, rename or deactivate units.
 * (Department changes are audit-logged by the Auditable trait.)
 */
class DepartmentController extends Controller
{
    /** GET /admin/departments?active=1 */
    public function index(Request $request): JsonResponse
    {
        $departments = Department::query()
            ->withCount([
                'users as staff_count' => fn ($q) => $q->where('status', 'active'),
            ])
            ->when($request->boolean('active'), fn ($q) => $q->where('is_active', true))
            ->orderBy('name')
            ->get()
            ->map(fn (Department $d) => $this->present($d));

        return response()->json(['data' => $departments]);
    }

    /** POST /admin/departments */
    public function store(Request $request): JsonResponse
    {
        $department = Department::create($this->validated($request));

        return response()->json(['data' => $this->present($department)], 201);
    }

    /** PUT /admin/departments/{id} */
    public function update(Request $request, Department $department): JsonResponse
    {
        $department->update($this->validated($request, $department));

        return response()->json(['data' => $this->present($department->loadCount(['users as staff_count' => fn ($q) => $q->where('status', 'active')]))]);
    }

    private function validated(Request $request, ?Department $department = null): array
    {
        $data = $request->validate([
            'code' => ['required', 'string', 'max:20', 'alpha_dash', Rule::unique('departments')->ignore($department?->id)],
            'name' => ['required', 'string', 'max:255', Rule::unique('departments')->ignore($department?->id)],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);
        $data['code'] = strtoupper($data['code']);

        return $data;
    }

    private function present(Department $d): array
    {
        return [
            'id' => $d->id,
            'code' => $d->code,
            'name' => $d->name,
            'description' => $d->description,
            'is_active' => $d->is_active,
            'staff_count' => $d->staff_count ?? 0,
        ];
    }
}
