<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Consultation;
use App\Models\Department;
use App\Support\ListQuery;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Consultation Monitoring: date, department, staff, patient code and status.
 * NEVER the chief complaint, diagnosis or notes. Confidential records show
 * only "Confidential record" (no patient code).
 */
class ConsultationController extends Controller
{
    /** GET /admin/consultations?from=&to=&department_id=&attended_by=&status= */
    public function index(Request $request): JsonResponse
    {
        $query = Consultation::query()
            ->select(['id', 'patient_id', 'appointment_id', 'department_id', 'attended_by', 'consultation_date', 'is_confidential', 'status'])
            ->with(['patient:id,patient_code', 'department:id,name', 'attendingStaff:id,first_name,middle_name,last_name,suffix']);

        $page = ListQuery::for($query, $request)
            // Searching by patient code never matches confidential records
            ->when('search', fn ($q, $term) => $q->where('is_confidential', false)->whereHas('patient', fn ($p) => $p->where('patient_code', 'like', '%'.$term.'%')))
            ->dateRange('consultation_date')
            ->filter('department_id')
            ->filter('attended_by')
            ->filter('status')
            ->sort(['consultation_date' => 'consultation_date', 'status' => 'status'], 'consultation_date')
            ->paginate();

        $page->getCollection()->transform(fn (Consultation $c) => [
            'id' => $c->id,
            'consultation_date' => $c->consultation_date->toIso8601String(),
            'department' => $c->department?->name,
            'attending_staff' => $c->is_confidential ? null : $c->attendingStaff?->full_name,
            'patient_code' => $c->is_confidential ? null : $c->patient?->patient_code,
            'is_confidential' => $c->is_confidential,
            'label' => $c->is_confidential ? 'Confidential record' : null,
            'source' => $c->appointment_id ? 'appointment' : 'walk_in',
            'status' => $c->status,
        ]);

        return response()->json($page);
    }

    /** GET /admin/consultations/stats?from=&to=  (defaults to the last 30 days) */
    public function stats(Request $request): JsonResponse
    {
        $to = CarbonImmutable::parse($request->input('to', 'today'))->endOfDay();
        $from = CarbonImmutable::parse($request->input('from', $to->subDays(29)->toDateString()))->startOfDay();

        $rows = Consultation::whereBetween('consultation_date', [$from, $to])->get(['department_id', 'consultation_date', 'status', 'is_confidential']);
        $departments = Department::pluck('name', 'id');

        $perDay = [];
        for ($d = $from; $d->lte($to); $d = $d->addDay()) {
            $perDay[$d->toDateString()] = 0;
        }
        foreach ($rows as $row) {
            $perDay[$row->consultation_date->toDateString()] = ($perDay[$row->consultation_date->toDateString()] ?? 0) + 1;
        }

        return response()->json(['data' => [
            'from' => $from->toDateString(),
            'to' => $to->toDateString(),
            'total' => $rows->count(),
            'confidential' => $rows->where('is_confidential', true)->count(),
            'by_status' => $rows->countBy('status'),
            'per_department' => $rows->countBy('department_id')
                ->map(fn ($total, $id) => ['department' => $departments[$id] ?? 'Unknown', 'total' => $total])
                ->sortByDesc('total')->values(),
            'per_day' => collect($perDay)->map(fn ($total, $date) => ['date' => $date, 'total' => $total])->values(),
        ]]);
    }
}
