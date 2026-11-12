<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\User;
use App\Services\AuditLogger;
use App\Support\PermissionCatalog;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Spatie\Permission\Models\Role;
use Spatie\Permission\PermissionRegistrar;

/**
 * Roles and the permission matrix.
 * System roles (super_admin, staff, citizen) cannot be renamed or deleted,
 * and the super_admin role's permissions are locked (prevents lock-outs and
 * keeps least privilege).
 */
class RoleController extends Controller
{
    public function __construct(private readonly AuditLogger $audit) {}

    /** GET /admin/roles */
    public function index(): JsonResponse
    {
        $roles = Role::query()
            ->with('permissions:id,name')
            ->orderByDesc('is_system')->orderBy('name')
            ->get()
            ->map(fn (Role $role) => $this->present($role));

        return response()->json(['data' => $roles]);
    }

    /** POST /admin/roles  { name, description?, permissions?: [] } */
    public function store(Request $request): JsonResponse
    {
        $data = $request->validate([
            'name' => ['required', 'string', 'max:50', 'regex:/^[a-z0-9_ ]+$/i'],
            'description' => ['nullable', 'string', 'max:255'],
            'permissions' => ['sometimes', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
        ]);

        $name = Str::snake(trim($data['name']));
        abort_if(Role::where('name', $name)->exists(), 422, "A role named \"{$name}\" already exists.");

        $role = Role::create(['name' => $name, 'guard_name' => 'web']);
        $role->forceFill(['description' => $data['description'] ?? null, 'is_system' => false])->save();
        $role->syncPermissions($data['permissions'] ?? []);

        $this->audit->log('created', 'roles', $role, [], ['name' => $name, 'permissions' => $data['permissions'] ?? []], "Created role \"{$name}\"");

        return response()->json(['data' => $this->present($role->load('permissions'))], 201);
    }

    /** PUT /admin/roles/{id}  { name?, description? } */
    public function update(Request $request, Role $role): JsonResponse
    {
        $data = $request->validate([
            'name' => ['sometimes', 'string', 'max:50', 'regex:/^[a-z0-9_ ]+$/i'],
            'description' => ['nullable', 'string', 'max:255'],
        ]);

        $old = ['name' => $role->name, 'description' => $role->description];

        if (isset($data['name'])) {
            $name = Str::snake(trim($data['name']));
            abort_if($role->is_system && $name !== $role->name, 422, 'System roles cannot be renamed.');
            abort_if(Role::where('name', $name)->whereKeyNot($role->id)->exists(), 422, "A role named \"{$name}\" already exists.");
            $role->name = $name;
        }
        if (array_key_exists('description', $data)) {
            $role->description = $data['description'];
        }
        $role->save();

        $this->audit->log('updated', 'roles', $role, $old, ['name' => $role->name, 'description' => $role->description], "Updated role \"{$role->name}\"");

        return response()->json(['data' => $this->present($role->load('permissions'))]);
    }

    /** DELETE /admin/roles/{id} */
    public function destroy(Role $role): Response
    {
        abort_if($role->is_system, 422, 'System roles cannot be deleted.');
        abort_if($this->userCounts()->get($role->id, 0) > 0, 422, 'Reassign the users of this role before deleting it.');

        $this->audit->log('deleted', 'roles', $role, ['name' => $role->name, 'permissions' => $role->permissions->pluck('name')], [], "Deleted role \"{$role->name}\"");
        $role->delete();

        return response()->noContent();
    }

    /** PUT /admin/roles/{id}/permissions  { permissions: [] } */
    public function syncPermissions(Request $request, Role $role): JsonResponse
    {
        abort_if($role->name === 'super_admin', 422, 'The Super Admin role\'s permissions are fixed by the system.');

        $data = $request->validate([
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
        ]);

        $old = $role->permissions->pluck('name')->sort()->values()->all();
        $role->syncPermissions($data['permissions']);
        app(PermissionRegistrar::class)->forgetCachedPermissions();
        $new = collect($data['permissions'])->sort()->values()->all();

        $this->audit->log('permissions_changed', 'roles', $role,
            ['permissions' => array_values(array_diff($old, $new))],
            ['permissions' => array_values(array_diff($new, $old))],
            "Updated permissions of role \"{$role->name}\"");

        return response()->json(['data' => $this->present($role->load('permissions'))]);
    }

    /** GET /admin/permissions  (grouped by module for the matrix) */
    public function permissions(): JsonResponse
    {
        $groups = collect(PermissionCatalog::PERMISSIONS)->map(fn ($actions, $module) => [
            'module' => $module,
            'label' => Str::headline($module),
            'permissions' => collect($actions)->map(fn ($description, $action) => [
                'name' => "{$module}.{$action}",
                'action' => $action,
                'description' => $description,
            ])->values(),
        ])->values();

        return response()->json(['data' => $groups]);
    }

    /**
     * Users per role, read from spatie's pivot table. (Role::users() resolves the user
     * model from the current auth guard, which is "sanctum" during API requests.)
     */
    private function userCounts(): \Illuminate\Support\Collection
    {
        return $this->userCounts ??= DB::table(config('permission.table_names.model_has_roles'))
            ->where('model_type', (new User)->getMorphClass())
            ->selectRaw('role_id, count(*) as total')
            ->groupBy('role_id')
            ->pluck('total', 'role_id');
    }

    private ?\Illuminate\Support\Collection $userCounts = null;

    private function present(Role $role): array
    {
        return [
            'id' => $role->id,
            'name' => $role->name,
            'label' => Str::headline($role->name),
            'description' => $role->description,
            'is_system' => (bool) $role->is_system,
            'is_locked' => $role->name === 'super_admin',
            'users_count' => (int) $this->userCounts()->get($role->id, 0),
            'permissions' => $role->permissions->pluck('name')->sort()->values(),
        ];
    }
}
