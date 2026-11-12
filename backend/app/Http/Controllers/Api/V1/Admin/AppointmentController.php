<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AppointmentResource;
use App\Models\Appointment;
use App\Models\HealthcareService;
use App\Services\AuditLogger;
use App\Support\ListQuery;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;

/**
 * Appointment Monitoring: read-only, except cancelling with a required reason.
 */
class AppointmentController extends Controller
{
    private const CANCELLABLE = ['pending', 'approved', 'rescheduled'];

    public function __construct(private readonly AuditLogger $audit) {}

    /** GET /admin/appointments?from=&to=&status=&healthcare_service_id=&department_id=&assigned_staff_id=&source= */
    public function index(Request $request): AnonymousResourceCollection
    {
        $query = Appointment::query()->with([
            'patient:id,patient_code,first_name,middle_name,last_name',
            'service:id,name,category,department_id', 'service.department:id,name',
            'assignedStaff:id,first_name,middle_name,last_name,suffix',
        ]);

        $page = ListQuery::for($query, $request)
            ->search(['reference_no', 'patient.patient_code'])
            ->dateRange('scheduled_date')
            ->filter('status')
            ->filter('source')
            ->filter('healthcare_service_id')
            ->filter('assigned_staff_id')
            ->when('department_id', fn ($q, $id) => $q->whereHas('service', fn ($s) => $s->where('department_id', $id)))
            ->sort([
                'scheduled_date' => fn ($q, $dir) => $q->orderBy('scheduled_date', $dir)->orderBy('scheduled_time', $dir),
                'reference_no' => 'reference_no',
                'status' => 'status',
                'created_at' => 'created_at',
            ], 'scheduled_date')
            ->paginate();

        return AppointmentResource::collection($page);
    }

    /** GET /admin/appointments/{id} */
    public function show(Appointment $appointment): AppointmentResource
    {
        return new AppointmentResource($appointment->load([
            'patient:id,patient_code,first_name,middle_name,last_name', 'service.department:id,name',
            'assignedStaff:id,first_name,middle_name,last_name,suffix', 'cancelledBy:id,first_name,middle_name,last_name,suffix',
        ]));
    }

    /**
     * GET /admin/appointments/calendar?month=2026-11&healthcare_service_id=
     * Per day: total booked, count per status, slot capacity and utilization.
     */
    public function calendar(Request $request): JsonResponse
    {
        $request->validate(['month' => ['nullable', 'date_format:Y-m']]);
        $month = CarbonImmutable::createFromFormat('Y-m-d', ($request->input('month') ?? now()->format('Y-m')).'-01')->startOfDay();
        $serviceId = $request->integer('healthcare_service_id') ?: null;

        $appointments = Appointment::query()
            ->whereBetween('scheduled_date', [$month, $month->endOfMonth()])
            ->when($serviceId, fn ($q) => $q->where('healthcare_service_id', $serviceId))
            ->get(['scheduled_date', 'status'])
            ->groupBy(fn ($a) => $a->scheduled_date->toDateString());

        // Capacity of a weekday = sum of slots_per_day of available services operating that day
        $services = HealthcareService::where('is_available', true)->whereNotNull('slots_per_day')
            ->when($serviceId, fn ($q) => $q->whereKey($serviceId))
            ->get(['operating_days', 'slots_per_day']);

        $days = [];
        for ($day = $month; $day->lte($month->endOfMonth()); $day = $day->addDay()) {
            $weekday = strtolower($day->format('D'));
            $capacity = $services->filter(fn ($s) => in_array($weekday, $s->operating_days ?? [], true))->sum('slots_per_day');
            $items = $appointments->get($day->toDateString(), collect());
            $booked = $items->where('status', '!=', 'cancelled')->count();

            $days[] = [
                'date' => $day->toDateString(),
                'total' => $items->count(),
                'booked' => $booked,
                'by_status' => $items->countBy('status'),
                'capacity' => $capacity,
                'utilization' => $capacity > 0 ? round($booked / $capacity * 100, 1) : null,
            ];
        }

        return response()->json(['data' => ['month' => $month->format('Y-m'), 'days' => $days]]);
    }

    /** PATCH /admin/appointments/{id}/cancel  { reason } */
    public function cancel(Request $request, Appointment $appointment): AppointmentResource
    {
        $data = $request->validate(['reason' => ['required', 'string', 'min:5', 'max:255']]);
        abort_unless(in_array($appointment->status, self::CANCELLABLE, true), 422, "A {$appointment->status} appointment can no longer be cancelled.");

        $old = $appointment->status;
        $appointment->update([
            'status' => 'cancelled',
            'cancellation_reason' => $data['reason'],
            'cancelled_by' => $request->user()->id,
            'cancelled_at' => now(),
        ]);

        $this->audit->log('cancelled', 'appointments', $appointment, ['status' => $old], ['status' => 'cancelled', 'reason' => $data['reason']], "Cancelled appointment {$appointment->reference_no}");

        return $this->show($appointment);
    }
}
