<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\ProgramRecord;
use App\Support\Domain;
use App\Support\ListQuery;
use App\Support\Mask;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Healthcare Program Monitoring.
 * TB and RTI/STI/HIV are confidential: admins only ever get aggregate counts
 * (no record list, no barangay breakdown, since small counts per barangay could identify people).
 */
class ProgramController extends Controller
{
    /** GET /admin/programs/summary */
    public function summary(): JsonResponse
    {
        $today = CarbonImmutable::today();
        $monthStart = $today->startOfMonth();
        $weekEnd = $today->addDays(7);

        $rows = ProgramRecord::get(['program', 'status', 'enrolled_at', 'next_follow_up']);

        $data = collect(Domain::PROGRAMS)->map(function ($label, $program) use ($rows, $today, $monthStart, $weekEnd) {
            $items = $rows->where('program', $program);
            $active = $items->where('status', 'active');

            return [
                'program' => $program,
                'label' => $label,
                'is_confidential' => in_array($program, Domain::CONFIDENTIAL_PROGRAMS, true),
                'total' => $items->count(),
                'active' => $active->count(),
                'new_this_month' => $items->filter(fn ($r) => $r->enrolled_at->gte($monthStart))->count(),
                'follow_ups_this_week' => $active->filter(fn ($r) => $r->next_follow_up && $r->next_follow_up->between($today, $weekEnd))->count(),
                'missed_follow_ups' => $active->filter(fn ($r) => $r->next_follow_up && $r->next_follow_up->lt($today))->count(),
            ];
        })->values();

        return response()->json(['data' => $data]);
    }

    /** GET /admin/programs/{program}/records?status=&barangay=&follow_up=missed|due */
    public function records(Request $request, string $program): JsonResponse
    {
        abort_unless(array_key_exists($program, Domain::PROGRAMS), 404);

        if ($this->isConfidential($program)) {
            return response()->json([
                'confidential' => true,
                'message' => 'Records of this program are confidential. Only aggregate counts are available to administrators.',
                'data' => [],
                'aggregates' => $this->aggregates($program),
            ]);
        }

        $today = CarbonImmutable::today();
        $query = ProgramRecord::query()
            ->select(['id', 'patient_id', 'program', 'status', 'enrolled_at', 'next_follow_up'])
            ->where('program', $program)
            ->with('patient:id,patient_code,first_name,middle_name,last_name,barangay');

        $page = ListQuery::for($query, $request)
            ->search(['patient.patient_code'])
            ->filter('status')
            ->when('barangay', fn ($q, $b) => $q->whereHas('patient', fn ($p) => $p->where('barangay', $b)))
            ->when('follow_up', fn ($q, $v) => match ($v) {
                'missed' => $q->where('status', 'active')->where('next_follow_up', '<', $today),
                'due' => $q->where('status', 'active')->whereBetween('next_follow_up', [$today, $today->addDays(7)]),
                default => $q,
            })
            ->sort(['enrolled_at' => 'enrolled_at', 'next_follow_up' => 'next_follow_up', 'status' => 'status'], 'enrolled_at')
            ->paginate();

        $page->getCollection()->transform(fn (ProgramRecord $r) => [
            'id' => $r->id,
            'patient_code' => $r->patient?->patient_code,
            'masked_name' => $r->patient ? Mask::name($r->patient->first_name, $r->patient->last_name, $r->patient->middle_name) : null,
            'barangay' => $r->patient?->barangay,
            'status' => $r->status,
            'enrolled_at' => $r->enrolled_at->toDateString(),
            'next_follow_up' => $r->next_follow_up?->toDateString(),
            'follow_up_state' => match (true) {
                $r->status !== 'active' || ! $r->next_follow_up => null,
                $r->next_follow_up->lt($today) => 'missed',
                $r->next_follow_up->lte($today->addDays(7)) => 'due',
                default => 'scheduled',
            },
        ]);

        return response()->json(array_merge(['confidential' => false], $page->toArray()));
    }

    /** GET /admin/programs/{program}/stats  (charts for the drill-down page) */
    public function stats(string $program): JsonResponse
    {
        abort_unless(array_key_exists($program, Domain::PROGRAMS), 404);

        $data = [
            'program' => $program,
            'label' => Domain::programLabel($program),
            'is_confidential' => $this->isConfidential($program),
            ...$this->aggregates($program),
        ];

        if (! $this->isConfidential($program)) {
            $data['by_barangay'] = ProgramRecord::where('program', $program)
                ->join('patients', 'patients.id', '=', 'program_records.patient_id')
                ->selectRaw('patients.barangay as barangay, count(*) as total')
                ->groupBy('patients.barangay')->orderByDesc('total')->limit(12)
                ->get()->map(fn ($r) => ['barangay' => $r->barangay, 'total' => (int) $r->total]);
        }

        return response()->json(['data' => $data]);
    }

    /** Counts that are safe to show for every program, confidential or not. */
    private function aggregates(string $program): array
    {
        $rows = ProgramRecord::where('program', $program)->get(['status', 'enrolled_at', 'next_follow_up']);
        $today = CarbonImmutable::today();
        $start = $today->startOfMonth()->subMonths(5);

        return [
            'total' => $rows->count(),
            'by_status' => $rows->countBy('status'),
            'missed_follow_ups' => $rows->where('status', 'active')->filter(fn ($r) => $r->next_follow_up && $r->next_follow_up->lt($today))->count(),
            'enrollments_by_month' => collect(range(0, 5))->map(function ($i) use ($start, $rows) {
                $month = $start->addMonths($i);

                return [
                    'month' => $month->format('Y-m'),
                    'label' => $month->format('M Y'),
                    'total' => $rows->filter(fn ($r) => $r->enrolled_at->format('Y-m') === $month->format('Y-m'))->count(),
                ];
            })->values(),
        ];
    }

    private function isConfidential(string $program): bool
    {
        return in_array($program, Domain::CONFIDENTIAL_PROGRAMS, true);
    }
}
