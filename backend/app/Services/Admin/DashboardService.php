<?php

namespace App\Services\Admin;

use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\Consultation;
use App\Models\Department;
use App\Models\DocumentApplication;
use App\Models\Feedback;
use App\Models\LaboratoryRequest;
use App\Models\Patient;
use App\Models\User;
use App\Support\Domain;
use Carbon\CarbonImmutable;
use Illuminate\Support\Collection;
use Illuminate\Support\Facades\DB;

/**
 * Numbers for the Dashboard Overview. Everything here is operational
 * (counts, statuses, dates). No clinical content is read.
 */
class DashboardService
{
    public function summary(): array
    {
        $today = CarbonImmutable::today();
        $monthStart = $today->startOfMonth();
        $labTarget = (int) config('healthup.lab_turnaround_target_hours', 72);

        return [
            'registered_patients' => Patient::where('registration_status', 'verified')->count(),
            'new_patients_this_month' => Patient::where('created_at', '>=', $monthStart)->count(),
            'active_staff' => User::staff()->active()->count(),
            'consultations_today' => Consultation::whereDate('consultation_date', $today)->count(),
            'pending_document_applications' => DocumentApplication::whereIn('status', ['pending', 'processing', 'for_approval'])->count(),
            'completed_services_this_month' => Appointment::where('status', 'completed')->where('scheduled_date', '>=', $monthStart)->count()
                + DocumentApplication::where('status', 'released')->where('released_at', '>=', $monthStart)->count()
                + LaboratoryRequest::where('status', 'released')->where('released_at', '>=', $monthStart)->count(),
            'appointments_today' => Appointment::whereDate('scheduled_date', $today)->whereNotIn('status', ['cancelled'])->count(),

            // "Needs attention" panel
            'attention' => [
                'pending_verifications' => Patient::where('registration_status', 'pending')->count(),
                'overdue_document_applications' => DocumentApplication::overdue()->count(),
                'unresolved_complaints' => Feedback::where('type', 'complaint')->whereIn('status', ['new', 'in_review'])->count(),
                'overdue_lab_requests' => LaboratoryRequest::where('status', '!=', 'released')->where('created_at', '<', now()->subHours($labTarget))->count(),
            ],
        ];
    }

    public function charts(): array
    {
        return [
            'appointments_per_day' => $this->appointmentsPerDay(30),
            'services_by_department' => $this->servicesByDepartment(30),
            'documents_by_status' => $this->documentsByStatus(),
            'registrations_per_month' => $this->registrationsPerMonth(6),
            'top_services' => $this->topServices(5, 90),
        ];
    }

    public function recentActivity(int $limit = 10): Collection
    {
        return AuditLog::with('user:id,first_name,middle_name,last_name,suffix')
            ->latest('created_at')->latest('id')
            ->limit($limit)
            ->get();
    }

    // ------------------------------------------------------------------ charts

    /** Grouped in PHP so the same code works on MySQL and SQLite. */
    private function appointmentsPerDay(int $days): array
    {
        $start = CarbonImmutable::today()->subDays($days - 1);
        $rows = Appointment::where('scheduled_date', '>=', $start)
            ->where('scheduled_date', '<=', CarbonImmutable::today())
            ->get(['scheduled_date', 'status'])
            ->groupBy(fn ($a) => $a->scheduled_date->toDateString());

        return collect(range(0, $days - 1))->map(function ($offset) use ($start, $rows) {
            $date = $start->addDays($offset)->toDateString();
            $day = $rows->get($date, collect());

            return [
                'date' => $date,
                'total' => $day->count(),
                'completed' => $day->where('status', 'completed')->count(),
                'cancelled' => $day->whereIn('status', ['cancelled', 'no_show'])->count(),
            ];
        })->all();
    }

    private function servicesByDepartment(int $days): array
    {
        $since = CarbonImmutable::today()->subDays($days);

        $appointments = Appointment::query()
            ->join('healthcare_services', 'healthcare_services.id', '=', 'appointments.healthcare_service_id')
            ->where('appointments.scheduled_date', '>=', $since)
            ->whereNotIn('appointments.status', ['cancelled'])
            ->groupBy('healthcare_services.department_id')
            ->selectRaw('healthcare_services.department_id as dept, count(*) as total')
            ->pluck('total', 'dept');

        $consultations = Consultation::where('consultation_date', '>=', $since)
            ->whereNull('appointment_id') // walk-ins (booked ones are already counted)
            ->groupBy('department_id')
            ->selectRaw('department_id, count(*) as total')
            ->pluck('total', 'department_id');

        return Department::orderBy('name')->get(['id', 'code', 'name'])
            ->map(fn ($d) => [
                'department' => $d->name,
                'code' => $d->code,
                'total' => (int) ($appointments[$d->id] ?? 0) + (int) ($consultations[$d->id] ?? 0),
            ])
            ->filter(fn ($row) => $row['total'] > 0)
            ->sortByDesc('total')->values()->all();
    }

    private function documentsByStatus(): array
    {
        $counts = DocumentApplication::groupBy('status')->selectRaw('status, count(*) as total')->pluck('total', 'status');

        return collect(Domain::DOCUMENT_STATUSES)
            ->map(fn ($status) => ['status' => $status, 'total' => (int) ($counts[$status] ?? 0)])
            ->all();
    }

    private function registrationsPerMonth(int $months): array
    {
        $start = CarbonImmutable::today()->startOfMonth()->subMonths($months - 1);
        $rows = Patient::where('created_at', '>=', $start)->get(['created_at'])
            ->countBy(fn ($p) => $p->created_at->format('Y-m'));

        return collect(range(0, $months - 1))->map(function ($i) use ($start, $rows) {
            $month = $start->addMonths($i);

            return ['month' => $month->format('Y-m'), 'label' => $month->format('M Y'), 'total' => (int) ($rows[$month->format('Y-m')] ?? 0)];
        })->all();
    }

    private function topServices(int $limit, int $days): array
    {
        return Appointment::query()
            ->join('healthcare_services', 'healthcare_services.id', '=', 'appointments.healthcare_service_id')
            ->where('appointments.scheduled_date', '>=', CarbonImmutable::today()->subDays($days))
            ->whereNotIn('appointments.status', ['cancelled'])
            ->groupBy('healthcare_services.id', 'healthcare_services.name')
            ->orderByDesc('total')
            ->limit($limit)
            ->get(['healthcare_services.name as service', DB::raw('count(*) as total')])
            ->map(fn ($row) => ['service' => $row->service, 'total' => (int) $row->total])
            ->all();
    }
}
