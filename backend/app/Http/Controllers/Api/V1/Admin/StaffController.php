<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\StaffRequest;
use App\Http\Resources\Admin\StaffResource;
use App\Models\User;
use App\Services\Admin\StaffService;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

/**
 * Staff Management: personnel accounts (staff + Super Admins). Citizens are not listed here.
 */
class StaffController extends Controller
{
    public function __construct(private readonly StaffService $staff) {}

    /** GET /admin/staff?search=&department_id=&status=&role=&sort=&direction= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = User::query()
            ->whereIn('user_type', [User::TYPE_STAFF, User::TYPE_SUPER_ADMIN])
            ->with(['department:id,code,name', 'roles:id,name']);

        $page = ListQuery::for($query, $request)
            ->search(['first_name', 'last_name', 'email', 'username', 'employee_id', 'position'])
            ->filter('department_id')
            ->filter('status')
            ->when('role', fn ($q, $role) => $q->role($role))
            ->sort([
                'name' => 'last_name',
                'email' => 'email',
                'position' => 'position',
                'status' => 'status',
                'last_login_at' => 'last_login_at',
                'created_at' => 'created_at',
            ], 'name', 'asc')
            ->paginate();

        return StaffResource::collection($page);
    }

    /** POST /admin/staff */
    public function store(StaffRequest $request): JsonResponse
    {
        [$user, $temporaryPassword] = $this->staff->create($request->validated(), $request->user());

        return (new StaffResource($user))
            ->additional(['meta' => ['temporary_password' => $temporaryPassword]])
            ->response()->setStatusCode(201);
    }

    /** GET /admin/staff/{id} */
    public function show(User $staff): StaffResource
    {
        $this->ensurePersonnel($staff);

        return new StaffResource($staff->load('department', 'roles', 'permissions'));
    }

    /** PUT /admin/staff/{id} */
    public function update(StaffRequest $request, User $staff): StaffResource
    {
        $this->ensurePersonnel($staff);

        return new StaffResource($this->staff->update($staff, $request->validated(), $request->user()));
    }

    /** PATCH /admin/staff/{id}/status  { status, reason? } */
    public function status(Request $request, User $staff): StaffResource
    {
        $this->ensurePersonnel($staff);
        $data = $request->validate([
            'status' => ['required', Rule::in([User::STATUS_ACTIVE, User::STATUS_INACTIVE, User::STATUS_SUSPENDED])],
            'reason' => ['nullable', 'string', 'max:255'],
        ]);

        return new StaffResource($this->staff->changeStatus($staff, $data['status'], $data['reason'] ?? null, $request->user()));
    }

    /** POST /admin/staff/{id}/reset-password  { send_email? } */
    public function resetPassword(Request $request, User $staff): JsonResponse
    {
        abort_unless($request->user()->can('staff.reset_password'), 403);
        $this->ensurePersonnel($staff);
        abort_if($staff->is($request->user()), 422, 'Use "Change password" to update your own password.');

        $temporary = $this->staff->resetPassword($staff, $request->boolean('send_email', true));

        return response()->json([
            'message' => "Password reset. {$staff->first_name} must change it on next sign-in.",
            'temporary_password' => $temporary, // shown once to the admin
        ]);
    }

    /** PUT /admin/staff/{id}/permissions  { permissions: [] }  (direct overrides) */
    public function permissions(Request $request, User $staff): StaffResource
    {
        abort_unless($request->user()->can('roles.manage'), 403);
        $this->ensurePersonnel($staff);
        $data = $request->validate([
            'permissions' => ['present', 'array'],
            'permissions.*' => ['string', Rule::exists('permissions', 'name')],
        ]);

        return new StaffResource($this->staff->syncDirectPermissions($staff, $data['permissions']));
    }

    private function ensurePersonnel(User $user): void
    {
        abort_if($user->user_type === User::TYPE_CITIZEN, 404);
    }
}
