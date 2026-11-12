<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\LaboratoryRequest;
use App\Support\Domain;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Laboratory Monitoring: the request pipeline and turnaround time.
 * The `result` column is never selected, so result values can't leak.
 */
class LaboratoryController extends Controller
{
    private const COLUMNS = [
        'id', 'reference_no', 'patient_id', 'requested_by', 'test_type', 'status', 'created_at',
        'sample_collected_at', 'processing_at', 'result_encoded_at', 'validated_at', 'released_at',
    ];

    /** GET /admin/laboratory-requests?status=&test_type=&from=&to=&overdue=1 */
    public function index(Request $request): JsonResponse
    {
        $target = $this->targetHours();
        $query = LaboratoryRequest::query()->select(self::COLUMNS)
            ->with(['patient:id,patient_code', 'requester:id,first_name,middle_name,last_name,suffix']);

        $page = ListQuery::for($query, $request)
            ->search(['reference_no', 'test_type', 'patient.patient_code'])
            ->filter('status')
            ->filter('test_type')
            ->dateRange('created_at')
            ->when('overdue', fn ($q, $v) => filter_var($v, FILTER_VALIDATE_BOOL)
                ? $q->where('status', '!=', 'released')->where('created_at', '<', now()->subHours($target)) : $q)
            ->sort(['created_at' => 'created_at', 'reference_no' => 'reference_no', 'status' => 'status', 'test_type' => 'test_type'], 'created_at')
            ->paginate();

        $page->getCollection()->transform(fn (LaboratoryRequest $lab) => $this->present($lab, $target));

        return response()->json($page);
    }

    /** GET /admin/laboratory-requests/stats?from=&to= */
    public function stats(Request $request): JsonResponse
    {
        $target = $this->targetHours();
        $query = LaboratoryRequest::query()
            ->when($request->date('from'), fn ($q, $from) => $q->where('created_at', '>=', $from->startOfDay()))
            ->when($request->date('to'), fn ($q, $to) => $q->where('created_at', '<=', $to->endOfDay()));

        $rows = $query->get(['test_type', 'status', 'created_at', 'released_at']);
        $released = $rows->whereNotNull('released_at');
        $tat = fn ($items) => $items->isEmpty() ? null
            : round($items->avg(fn ($r) => $r->created_at->diffInMinutes($r->released_at) / 60), 1);

        return response()->json(['data' => [
            'target_hours' => $target,
            'total' => $rows->count(),
            'by_status' => collect(Domain::LAB_STAGES)->mapWithKeys(fn ($s) => [$s => $rows->where('status', $s)->count()]),
            'average_turnaround_hours' => $tat($released),
            'overdue' => $rows->filter(fn ($r) => $r->status !== 'released' && $r->created_at->lt(now()->subHours($target)))->count(),
            'by_test_type' => $rows->groupBy('test_type')->map(fn ($items, $type) => [
                'test_type' => $type,
                'total' => $items->count(),
                'released' => $items->whereNotNull('released_at')->count(),
                'average_turnaround_hours' => $tat($items->whereNotNull('released_at')),
            ])->sortByDesc('total')->values(),
        ]]);
    }

    private function present(LaboratoryRequest $lab, int $target): array
    {
        $stages = collect(Domain::LAB_STAGE_COLUMNS)->map(fn ($column) => $lab->{$column}?->toIso8601String());
        $overdue = $lab->status !== 'released' && $lab->created_at->lt(now()->subHours($target));

        return [
            'id' => $lab->id,
            'reference_no' => $lab->reference_no,
            'test_type' => $lab->test_type,
            'status' => $lab->status,
            'patient_code' => $lab->patient?->patient_code,
            'requested_by' => $lab->requester?->full_name,
            'stages' => $stages,
            'turnaround_hours' => $lab->turnaround_hours,
            'age_hours' => $lab->released_at ? null : round($lab->created_at->diffInMinutes(now()) / 60, 1),
            'is_overdue' => $overdue,
            'requested_at' => $lab->created_at->toIso8601String(),
        ];
    }

    private function targetHours(): int
    {
        return (int) config('healthup.lab_turnaround_target_hours', 72);
    }
}
