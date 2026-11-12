<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\RequirementResource;
use App\Http\Resources\Admin\ServiceResource;
use App\Models\HealthcareService;
use App\Models\ServiceRequirement;
use App\Services\AuditLogger;
use App\Support\ListQuery;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Http\Response;
use Illuminate\Support\Facades\DB;
use Illuminate\Validation\Rule;

/**
 * Healthcare services and their requirements. Nothing about fees,
 * schedules or requirements is hard-coded; the MHO edits them here.
 */
class ServiceController extends Controller
{
    private const DAYS = ['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'];

    public function __construct(private readonly AuditLogger $audit) {}

    /** GET /admin/services?department_id=&category=&is_available= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = HealthcareService::query()->with('department:id,code,name')->withCount('requirements');

        $page = ListQuery::for($query, $request)
            ->search(['name', 'code'])
            ->filter('department_id')
            ->filter('category')
            ->when('is_available', fn ($q, $v) => $q->where('is_available', filter_var($v, FILTER_VALIDATE_BOOL)))
            ->sort(['name' => 'name', 'code' => 'code', 'category' => 'category', 'updated_at' => 'updated_at'], 'name', 'asc')
            ->paginate();

        return ServiceResource::collection($page);
    }

    /** GET /admin/services/{id} */
    public function show(HealthcareService $service): ServiceResource
    {
        return new ServiceResource($service->load(['department:id,code,name', 'requirements'])->loadCount('requirements'));
    }

    /** POST /admin/services */
    public function store(Request $request): Response|ServiceResource
    {
        $service = HealthcareService::create($this->validated($request));

        return (new ServiceResource($service->load(['department:id,code,name', 'requirements'])->loadCount('requirements')))
            ->response()->setStatusCode(201);
    }

    /** PUT /admin/services/{id} */
    public function update(Request $request, HealthcareService $service): ServiceResource
    {
        $service->update($this->validated($request, $service));

        return new ServiceResource($service->load(['department:id,code,name', 'requirements'])->loadCount('requirements'));
    }

    /** PATCH /admin/services/{id}/availability  { is_available } */
    public function availability(Request $request, HealthcareService $service): ServiceResource
    {
        $service->update($request->validate(['is_available' => ['required', 'boolean']]));

        return new ServiceResource($service->load('department:id,code,name')->loadCount('requirements'));
    }

    // ------------------------------------------------------------------ requirements

    /** GET /admin/services/{id}/requirements */
    public function requirements(HealthcareService $service): AnonymousResourceCollection
    {
        return RequirementResource::collection($service->requirements);
    }

    /** POST /admin/services/{id}/requirements */
    public function storeRequirement(Request $request, HealthcareService $service): Response|RequirementResource
    {
        $data = $this->validatedRequirement($request);
        $data['sort_order'] = (int) $service->requirements()->max('sort_order') + 1;

        return (new RequirementResource($service->requirements()->create($data)))->response()->setStatusCode(201);
    }

    /** PUT /admin/services/{id}/requirements/{requirementId} */
    public function updateRequirement(Request $request, HealthcareService $service, ServiceRequirement $requirement): RequirementResource
    {
        abort_unless($requirement->healthcare_service_id === $service->id, 404);
        $requirement->update($this->validatedRequirement($request));

        return new RequirementResource($requirement);
    }

    /** DELETE /admin/services/{id}/requirements/{requirementId} */
    public function destroyRequirement(HealthcareService $service, ServiceRequirement $requirement): Response
    {
        abort_unless($requirement->healthcare_service_id === $service->id, 404);
        $requirement->delete();

        return response()->noContent();
    }

    /** PUT /admin/services/{id}/requirements/reorder  { ids: [3, 1, 2] } */
    public function reorderRequirements(Request $request, HealthcareService $service): AnonymousResourceCollection
    {
        $ids = $request->validate(['ids' => ['required', 'array'], 'ids.*' => ['integer']])['ids'];
        $owned = $service->requirements()->pluck('id')->all();
        abort_if(array_diff($ids, $owned) || count($ids) !== count($owned), 422, 'The list must contain every requirement of this service exactly once.');

        DB::transaction(function () use ($ids) {
            foreach ($ids as $index => $id) {
                ServiceRequirement::whereKey($id)->update(['sort_order' => $index + 1]);
            }
        });
        $this->audit->log('reordered', 'services', $service, [], ['order' => $ids], "Reordered requirements of {$service->name}");

        return RequirementResource::collection($service->requirements()->get());
    }

    // ------------------------------------------------------------------ validation

    private function validated(Request $request, ?HealthcareService $service = null): array
    {
        return $request->validate([
            'department_id' => ['required', Rule::exists('departments', 'id')],
            'code' => ['required', 'string', 'max:30', 'alpha_dash', Rule::unique('healthcare_services')->ignore($service?->id)],
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:2000'],
            'category' => ['required', Rule::in(['consultation', 'laboratory', 'program', 'document'])],
            'is_available' => ['sometimes', 'boolean'],
            'requires_appointment' => ['required', 'boolean'],
            'fee' => ['nullable', 'numeric', 'min:0', 'max:999999'],
            'processing_days' => ['nullable', 'integer', 'min:0', 'max:365'],
            'operating_days' => ['present', 'array'],
            'operating_days.*' => [Rule::in(self::DAYS)],
            'slots_per_day' => ['nullable', 'integer', 'min:1', 'max:1000'],
        ]);
    }

    private function validatedRequirement(Request $request): array
    {
        return $request->validate([
            'name' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'is_mandatory' => ['sometimes', 'boolean'],
        ]);
    }
}
