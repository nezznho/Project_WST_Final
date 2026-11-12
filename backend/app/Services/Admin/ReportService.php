<?php

namespace App\Services\Admin;

use App\Models\Appointment;
use App\Models\DocumentApplication;
use App\Models\Feedback;
use App\Models\HealthcareService;
use App\Models\LaboratoryRequest;
use App\Models\Patient;
use App\Models\ProgramRecord;
use App\Support\Domain;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use InvalidArgumentException;

/**
 * Builds every report in ONE shape so the preview UI and the PDF / Excel / CSV
 * exports can all use the same data:
 *
 *   title, description, period, summary[], chart{type, x, series[], data[]}, columns[], rows[]
 *
 * Reports contain operational aggregates only, never clinical content.
 */
class ReportService
{
    public const TYPES = [
        'service-utilization' => 'Service Utilization',
        'appointments' => 'Appointments',
        'patient-registrations' => 'Patient Registrations',
        'document-applications' => 'Document Applications',
        'program-summary' => 'Program Summary',
        'laboratory-turnaround' => 'Laboratory Turnaround',
        'feedback-summary' => 'Feedback Summary',
    ];

    private CarbonImmutable $from;
    private CarbonImmutable $to;
    private ?int $departmentId;

    public function build(string $type, ?string $from, ?string $to, ?int $departmentId = null): array
    {
        if (! array_key_exists($type, self::TYPES)) {
            throw new InvalidArgumentException("Unknown report type [{$type}].");
        }

        $this->to = CarbonImmutable::parse($to ?? 'today')->endOfDay();
        $this->from = CarbonImmutable::parse($from ?? $this->to->subDays(29)->toDateString())->startOfDay();
        $this->departmentId = $departmentId;

        $report = match ($type) {
            'service-utilization' => $this->serviceUtilization(),
            'appointments' => $this->appointments(),
            'patient-registrations' => $this->patientRegistrations(),
            'document-applications' => $this->documentApplications(),
            'program-summary' => $this->programSummary(),
            'laboratory-turnaround' => $this->laboratoryTurnaround(),
            'feedback-summary' => $this->feedbackSummary(),
        };

        return [
            'type' => $type,
            'title' => self::TYPES[$type].' Report',
            'period' => ['from' => $this->from->toDateString(), 'to' => $this->to->toDateString()],
            'department_id' => $departmentId,
            'generated_at' => now()->toIso8601String(),
            ...$report,
        ];
    }

    // ------------------------------------------------------------------ reports

    private function serviceUtilization(): array
    {
        $appointments = Appointment::whereBetween('scheduled_date', [$this->from, $this->to])
            ->when($this->departmentId, fn ($q) => $q->whereHas('service', fn ($s) => $s->where('department_id', $this->departmentId)))
            ->get(['healthcare_service_id', 'status']);
        $services = HealthcareService::with('department:id,name')->get()->keyBy('id');

        $rows = $appointments->groupBy('healthcare_service_id')->map(function (Collection $items, $serviceId) use ($services) {
            $done = $items->where('status', 'completed')->count();
            $closed = $items->whereIn('status', ['completed', 'no_show'])->count();

            return [
                'service' => $services[$serviceId]?->name ?? 'Unknown',
                'department' => $services[$serviceId]?->department?->name,
                'total' => $items->count(),
                'completed' => $done,
                'cancelled' => $items->where('status', 'cancelled')->count(),
                'no_show' => $items->where('status', 'no_show')->count(),
                'completion_rate' => $closed ? round($done / $closed * 100, 1) : null,
            ];
        })->sortByDesc('total')->values();

        return [
            'description' => 'Appointments per healthcare service and how many were completed.',
            'summary' => [
                ['label' => 'Total appointments', 'value' => $rows->sum('total')],
                ['label' => 'Completed', 'value' => $rows->sum('completed')],
                ['label' => 'Cancelled', 'value' => $rows->sum('cancelled')],
                ['label' => 'No-show', 'value' => $rows->sum('no_show')],
            ],
            'chart' => ['type' => 'bar', 'x' => 'service', 'series' => [['key' => 'completed', 'label' => 'Completed'], ['key' => 'cancelled', 'label' => 'Cancelled']], 'data' => $rows->take(10)->values()],
            'columns' => $this->columns(['service' => 'Service', 'department' => 'Department', 'total' => 'Total', 'completed' => 'Completed', 'cancelled' => 'Cancelled', 'no_show' => 'No-show', 'completion_rate' => 'Completion rate (%)']),
            'rows' => $rows,
        ];
    }

    private function appointments(): array
    {
        $items = Appointment::whereBetween('scheduled_date', [$this->from, $this->to])
            ->when($this->departmentId, fn ($q) => $q->whereHas('service', fn ($s) => $s->where('department_id', $this->departmentId)))
            ->get(['scheduled_date', 'status', 'source']);
        $byDate = $items->groupBy(fn ($a) => $a->scheduled_date->toDateString());

        $rows = collect();
        for ($d = $this->from; $d->lte($this->to); $d = $d->addDay()) {
            $day = $byDate->get($d->toDateString(), collect());
            $rows->push([
                'date' => $d->toDateString(),
                'total' => $day->count(),
                'completed' => $day->where('status', 'completed')->count(),
                'cancelled' => $day->where('status', 'cancelled')->count(),
                'no_show' => $day->where('status', 'no_show')->count(),
                'online' => $day->where('source', 'online')->count(),
                'walk_in' => $day->where('source', 'walk_in')->count(),
            ]);
        }

        return [
            'description' => 'Daily appointments by outcome and booking source.',
            'summary' => [
                ['label' => 'Total appointments', 'value' => $items->count()],
                ['label' => 'Completed', 'value' => $items->where('status', 'completed')->count()],
                ['label' => 'Online bookings', 'value' => $items->where('source', 'online')->count()],
                ['label' => 'Walk-ins', 'value' => $items->where('source', 'walk_in')->count()],
            ],
            'chart' => ['type' => 'line', 'x' => 'date', 'series' => [['key' => 'total', 'label' => 'Total'], ['key' => 'completed', 'label' => 'Completed']], 'data' => $rows->values()],
            'columns' => $this->columns(['date' => 'Date', 'total' => 'Total', 'completed' => 'Completed', 'cancelled' => 'Cancelled', 'no_show' => 'No-show', 'online' => 'Online', 'walk_in' => 'Walk-in']),
            'rows' => $rows,
        ];
    }

    private function patientRegistrations(): array
    {
        $patients = Patient::whereBetween('created_at', [$this->from, $this->to])->get(['barangay', 'registration_status', 'sex', 'created_at']);

        $rows = $patients->groupBy('barangay')->map(fn ($items, $barangay) => [
            'barangay' => $barangay,
            'total' => $items->count(),
            'verified' => $items->where('registration_status', 'verified')->count(),
            'pending' => $items->where('registration_status', 'pending')->count(),
            'rejected' => $items->where('registration_status', 'rejected')->count(),
            'male' => $items->where('sex', 'male')->count(),
            'female' => $items->where('sex', 'female')->count(),
        ])->sortByDesc('total')->values();

        $monthly = $patients->groupBy(fn ($p) => $p->created_at->format('Y-m'))->sortKeys()
            ->map(fn ($items, $month) => ['month' => CarbonImmutable::createFromFormat('Y-m', $month)->format('M Y'), 'total' => $items->count()])->values();

        return [
            'description' => 'New patient registrations by barangay.',
            'summary' => [
                ['label' => 'New registrations', 'value' => $patients->count()],
                ['label' => 'Verified', 'value' => $patients->where('registration_status', 'verified')->count()],
                ['label' => 'Pending', 'value' => $patients->where('registration_status', 'pending')->count()],
                ['label' => 'Barangays reached', 'value' => $rows->count()],
            ],
            'chart' => ['type' => 'bar', 'x' => 'month', 'series' => [['key' => 'total', 'label' => 'Registrations']], 'data' => $monthly],
            'columns' => $this->columns(['barangay' => 'Barangay', 'total' => 'Total', 'verified' => 'Verified', 'pending' => 'Pending', 'rejected' => 'Rejected', 'male' => 'Male', 'female' => 'Female']),
            'rows' => $rows,
        ];
    }

    private function documentApplications(): array
    {
        $items = DocumentApplication::with('service:id,processing_days,department_id')
            ->whereBetween('submitted_at', [$this->from, $this->to])
            ->when($this->departmentId, fn ($q) => $q->whereHas('service', fn ($s) => $s->where('department_id', $this->departmentId)))
            ->get(['id', 'healthcare_service_id', 'document_type', 'status', 'submitted_at', 'released_at']);

        $rows = collect(Domain::DOCUMENT_TYPES)->map(function ($label, $type) use ($items) {
            $group = $items->where('document_type', $type);
            $released = $group->whereNotNull('released_at');

            return [
                'document_type' => $label,
                'total' => $group->count(),
                'released' => $group->where('status', 'released')->count(),
                'rejected' => $group->where('status', 'rejected')->count(),
                'open' => $group->whereNotIn('status', DocumentApplication::CLOSED_STATUSES)->count(),
                'overdue' => $group->filter->is_overdue->count(),
                'average_processing_days' => $released->isEmpty() ? null : round($released->avg(fn ($d) => $d->submitted_at->diffInMinutes($d->released_at) / 1440), 1),
            ];
        })->filter(fn ($r) => $r['total'] > 0)->values();

        return [
            'description' => 'Document applications by type with processing time (MHO part only for civil-registry-related documents).',
            'summary' => [
                ['label' => 'Applications', 'value' => $items->count()],
                ['label' => 'Released', 'value' => $items->where('status', 'released')->count()],
                ['label' => 'Open', 'value' => $items->whereNotIn('status', DocumentApplication::CLOSED_STATUSES)->count()],
                ['label' => 'Overdue', 'value' => $items->filter->is_overdue->count()],
            ],
            'chart' => ['type' => 'bar', 'x' => 'document_type', 'series' => [['key' => 'released', 'label' => 'Released'], ['key' => 'open', 'label' => 'Open']], 'data' => $rows],
            'columns' => $this->columns(['document_type' => 'Document type', 'total' => 'Total', 'released' => 'Released', 'rejected' => 'Rejected', 'open' => 'Open', 'overdue' => 'Overdue', 'average_processing_days' => 'Avg. processing (days)']),
            'rows' => $rows,
        ];
    }

    private function programSummary(): array
    {
        $today = CarbonImmutable::today();
        $records = ProgramRecord::when($this->departmentId, fn ($q) => $q->where('department_id', $this->departmentId))
            ->get(['program', 'status', 'enrolled_at', 'next_follow_up']);

        $rows = collect(Domain::PROGRAMS)->map(function ($label, $program) use ($records, $today) {
            $group = $records->where('program', $program);

            return [
                'program' => $label.(in_array($program, Domain::CONFIDENTIAL_PROGRAMS, true) ? ' (confidential, counts only)' : ''),
                'enrolled_in_period' => $group->filter(fn ($r) => $r->enrolled_at->between($this->from, $this->to))->count(),
                'active' => $group->where('status', 'active')->count(),
                'completed' => $group->where('status', 'completed')->count(),
                'defaulted' => $group->where('status', 'defaulted')->count(),
                'missed_follow_ups' => $group->where('status', 'active')->filter(fn ($r) => $r->next_follow_up && $r->next_follow_up->lt($today))->count(),
            ];
        })->filter(fn ($r) => $r['enrolled_in_period'] + $r['active'] > 0)->values();

        return [
            'description' => 'Program enrollment and follow-up status. Confidential programs are reported as counts only.',
            'summary' => [
                ['label' => 'Enrolled in period', 'value' => $rows->sum('enrolled_in_period')],
                ['label' => 'Active enrollees', 'value' => $rows->sum('active')],
                ['label' => 'Completed', 'value' => $rows->sum('completed')],
                ['label' => 'Missed follow-ups', 'value' => $rows->sum('missed_follow_ups')],
            ],
            'chart' => ['type' => 'bar', 'x' => 'program', 'series' => [['key' => 'active', 'label' => 'Active'], ['key' => 'enrolled_in_period', 'label' => 'Enrolled in period']], 'data' => $rows],
            'columns' => $this->columns(['program' => 'Program', 'enrolled_in_period' => 'Enrolled in period', 'active' => 'Active', 'completed' => 'Completed', 'defaulted' => 'Defaulted', 'missed_follow_ups' => 'Missed follow-ups']),
            'rows' => $rows,
        ];
    }

    private function laboratoryTurnaround(): array
    {
        $target = (int) config('healthup.lab_turnaround_target_hours', 72);
        $items = LaboratoryRequest::whereBetween('created_at', [$this->from, $this->to])->get(['test_type', 'status', 'created_at', 'released_at']);
        $hours = fn ($r) => $r->created_at->diffInMinutes($r->released_at) / 60;

        $rows = $items->groupBy('test_type')->map(function ($group, $type) use ($target, $hours) {
            $released = $group->whereNotNull('released_at');

            return [
                'test_type' => $type,
                'total' => $group->count(),
                'released' => $released->count(),
                'average_hours' => $released->isEmpty() ? null : round($released->avg($hours), 1),
                'within_target_pct' => $released->isEmpty() ? null : round($released->filter(fn ($r) => $hours($r) <= $target)->count() / $released->count() * 100, 1),
                'overdue' => $group->filter(fn ($r) => $r->status !== 'released' && $r->created_at->lt(now()->subHours($target)))->count(),
            ];
        })->sortByDesc('total')->values();

        $released = $items->whereNotNull('released_at');

        return [
            'description' => "Laboratory turnaround time from request to release (target: {$target} hours). No result values are included.",
            'summary' => [
                ['label' => 'Requests', 'value' => $items->count()],
                ['label' => 'Released', 'value' => $released->count()],
                ['label' => 'Avg. turnaround (hrs)', 'value' => $released->isEmpty() ? '-' : round($released->avg($hours), 1)],
                ['label' => 'Overdue', 'value' => $rows->sum('overdue')],
            ],
            'chart' => ['type' => 'bar', 'x' => 'test_type', 'series' => [['key' => 'average_hours', 'label' => 'Avg. hours']], 'data' => $rows],
            'columns' => $this->columns(['test_type' => 'Test', 'total' => 'Requests', 'released' => 'Released', 'average_hours' => 'Avg. turnaround (hrs)', 'within_target_pct' => 'Within target (%)', 'overdue' => 'Overdue']),
            'rows' => $rows,
        ];
    }

    private function feedbackSummary(): array
    {
        $items = Feedback::with('service:id,name,department_id')
            ->whereBetween('created_at', [$this->from, $this->to])
            ->when($this->departmentId, fn ($q) => $q->whereHas('service', fn ($s) => $s->where('department_id', $this->departmentId)))
            ->get(['id', 'healthcare_service_id', 'type', 'rating', 'status']);

        $rows = $items->groupBy(fn ($f) => $f->service?->name ?? 'General')->map(fn ($group, $service) => [
            'service' => $service,
            'total' => $group->count(),
            'average_rating' => $group->whereNotNull('rating')->isEmpty() ? null : round($group->whereNotNull('rating')->avg('rating'), 2),
            'complaints' => $group->where('type', 'complaint')->count(),
            'suggestions' => $group->where('type', 'suggestion')->count(),
            'resolved' => $group->where('status', 'resolved')->count(),
        ])->sortByDesc('total')->values();

        $distribution = collect(range(1, 5))->map(fn ($star) => ['rating' => "{$star} star", 'total' => $items->where('rating', $star)->count()]);

        return [
            'description' => 'Ratings, complaints and suggestions per service.',
            'summary' => [
                ['label' => 'Feedback received', 'value' => $items->count()],
                ['label' => 'Average rating', 'value' => $items->whereNotNull('rating')->isEmpty() ? '-' : round($items->whereNotNull('rating')->avg('rating'), 2)],
                ['label' => 'Complaints', 'value' => $items->where('type', 'complaint')->count()],
                ['label' => 'Resolved', 'value' => $items->where('status', 'resolved')->count()],
            ],
            'chart' => ['type' => 'bar', 'x' => 'rating', 'series' => [['key' => 'total', 'label' => 'Responses']], 'data' => $distribution],
            'columns' => $this->columns(['service' => 'Service', 'total' => 'Feedback', 'average_rating' => 'Avg. rating', 'complaints' => 'Complaints', 'suggestions' => 'Suggestions', 'resolved' => 'Resolved']),
            'rows' => $rows,
        ];
    }

    private function columns(array $map): array
    {
        return collect($map)->map(fn ($label, $key) => ['key' => $key, 'label' => $label])->values()->all();
    }
}
