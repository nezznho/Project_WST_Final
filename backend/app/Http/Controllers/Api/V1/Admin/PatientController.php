<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\PatientListResource;
use App\Http\Resources\Admin\PatientResource;
use App\Models\Patient;
use App\Services\Admin\PatientService;
use App\Services\AuditLogger;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Illuminate\Validation\Rule;

class PatientController extends Controller
{
    public function __construct(private readonly PatientService $patients, private readonly AuditLogger $audit) {}

    /** GET /admin/patients  (masked list) */
    public function index(Request $request): AnonymousResourceCollection
    {
        $page = ListQuery::for(Patient::query(), $request)
            ->search(['patient_code', 'first_name', 'last_name'])
            ->filter('barangay')
            ->filter('registration_status')
            ->filter('sex')
            ->when('has_account', fn ($q, $v) => filter_var($v, FILTER_VALIDATE_BOOL) ? $q->whereNotNull('user_id') : $q->whereNull('user_id'))
            ->dateRange('created_at')
            ->sort([
                'patient_code' => 'patient_code',
                'name' => 'last_name',
                'barangay' => 'barangay',
                'registered_at' => 'created_at',
                'status' => 'registration_status',
            ], 'registered_at')
            ->paginate();

        return PatientListResource::collection($page);
    }

    /** GET /admin/patients/{id}  (full profile; requires patients.view_full_profile; audit-logged) */
    public function show(Patient $patient): PatientResource
    {
        $this->audit->log('viewed', 'patients', $patient, description: "Viewed full profile of {$patient->patient_code}");

        return new PatientResource(
            $patient->load(['user', 'registeredBy:id,first_name,middle_name,last_name,suffix']),
            $this->patients->serviceSummary($patient),
        );
    }

    /** PUT /admin/patients/{id}  (demographics only) */
    public function update(Request $request, Patient $patient): PatientResource
    {
        $data = $request->validate([
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'suffix' => ['nullable', 'string', 'max:20'],
            'sex' => ['required', Rule::in(['male', 'female'])],
            'birthdate' => ['required', 'date', 'before_or_equal:today'],
            'civil_status' => ['nullable', Rule::in(['single', 'married', 'widowed', 'separated'])],
            'contact_number' => ['nullable', 'regex:/^09\d{9}$/'],
            'email' => ['nullable', 'email', 'max:255'],
            'barangay' => ['required', Rule::in(config('healthup.barangays'))],
            'purok_street' => ['nullable', 'string', 'max:255'],
            'philhealth_no' => ['nullable', 'string', 'max:20'],
        ], ['contact_number.regex' => 'Use an 11-digit mobile number starting with 09.']);

        $patient->update($data);

        return new PatientResource($patient->load(['user', 'registeredBy:id,first_name,middle_name,last_name,suffix']), $this->patients->serviceSummary($patient));
    }

    /** PATCH /admin/patients/{id}/verification  { status: verified|rejected, remarks? } */
    public function verification(Request $request, Patient $patient): PatientListResource
    {
        $data = $request->validate([
            'status' => ['required', Rule::in(['verified', 'rejected'])],
            'remarks' => ['nullable', 'required_if:status,rejected', 'string', 'max:255'],
        ], ['remarks.required_if' => 'Give a reason when rejecting a registration.']);

        return new PatientListResource($this->patients->verify($patient, $data['status'], $data['remarks'] ?? null));
    }

    /** PATCH /admin/patients/{id}/account-status  { status } */
    public function accountStatus(Request $request, Patient $patient): JsonResponse
    {
        $data = $request->validate(['status' => ['required', Rule::in(['active', 'inactive', 'suspended'])]]);
        $account = $this->patients->changeAccountStatus($patient, $data['status']);

        return response()->json(['data' => ['id' => $account->id, 'status' => $account->status]]);
    }

    /** GET /admin/patients/barangays  (filter options) */
    public function barangays(): JsonResponse
    {
        return response()->json(['data' => config('healthup.barangays')]);
    }
}
