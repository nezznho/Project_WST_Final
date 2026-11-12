<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\Feedback;
use App\Support\ListQuery;
use App\Support\Mask;
use Carbon\CarbonImmutable;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;

class FeedbackController extends Controller
{
    /** GET /admin/feedback?type=&rating=&healthcare_service_id=&status=&from=&to= */
    public function index(Request $request): JsonResponse
    {
        $query = Feedback::query()->with(['service:id,name', 'patient:id,patient_code,first_name,middle_name,last_name']);

        $page = ListQuery::for($query, $request)
            ->search(['subject', 'message'])
            ->filter('type')
            ->filter('rating')
            ->filter('status')
            ->filter('healthcare_service_id')
            ->dateRange('created_at')
            ->sort(['created_at' => 'created_at', 'rating' => 'rating', 'status' => 'status'], 'created_at')
            ->paginate();

        $page->getCollection()->transform(fn (Feedback $f) => $this->present($f));

        return response()->json($page);
    }

    /** GET /admin/feedback/{id} */
    public function show(Feedback $feedback): JsonResponse
    {
        return response()->json(['data' => $this->present($feedback->load(['service:id,name', 'patient:id,patient_code,first_name,middle_name,last_name', 'handler:id,first_name,middle_name,last_name,suffix']), true)]);
    }

    /** PATCH /admin/feedback/{id}  { status, response? } */
    public function update(Request $request, Feedback $feedback): JsonResponse
    {
        abort_unless($request->user()->can('feedback.manage'), 403);
        $data = $request->validate([
            'status' => ['required', Rule::in(['new', 'in_review', 'resolved', 'dismissed'])],
            'response' => ['nullable', 'required_if:status,resolved', 'string', 'max:2000'],
        ], ['response.required_if' => 'Write a response before marking the feedback as resolved.']);

        $feedback->update([
            ...$data,
            'handled_by' => $request->user()->id,
            'responded_at' => ! empty($data['response']) ? now() : $feedback->responded_at,
        ]);

        return $this->show($feedback);
    }

    /** GET /admin/feedback/stats  (average rating per service, complaint trend) */
    public function stats(): JsonResponse
    {
        $rows = Feedback::with('service:id,name')->get(['id', 'healthcare_service_id', 'type', 'rating', 'status', 'created_at']);
        $start = CarbonImmutable::today()->startOfMonth()->subMonths(5);

        return response()->json(['data' => [
            'total' => $rows->count(),
            'average_rating' => $rows->whereNotNull('rating')->isEmpty() ? null : round($rows->whereNotNull('rating')->avg('rating'), 2),
            'by_type' => $rows->countBy('type'),
            'by_status' => $rows->countBy('status'),
            'rating_distribution' => collect(range(1, 5))->map(fn ($r) => ['rating' => $r, 'total' => $rows->where('rating', $r)->count()]),
            'average_rating_per_service' => $rows->whereNotNull('rating')->groupBy(fn ($f) => $f->service?->name ?? 'General')
                ->map(fn ($items, $service) => ['service' => $service, 'average' => round($items->avg('rating'), 2), 'count' => $items->count()])
                ->sortByDesc('count')->values(),
            'complaints_per_month' => collect(range(0, 5))->map(function ($i) use ($start, $rows) {
                $month = $start->addMonths($i);
                $inMonth = $rows->filter(fn ($f) => $f->created_at->format('Y-m') === $month->format('Y-m'));

                return [
                    'month' => $month->format('M Y'),
                    'complaints' => $inMonth->where('type', 'complaint')->count(),
                    'suggestions' => $inMonth->where('type', 'suggestion')->count(),
                    'ratings' => $inMonth->where('type', 'rating')->count(),
                ];
            }),
        ]]);
    }

    private function present(Feedback $f, bool $detail = false): array
    {
        return [
            'id' => $f->id,
            'type' => $f->type,
            'rating' => $f->rating,
            'subject' => $f->subject,
            'message' => $detail ? $f->message : mb_strimwidth($f->message, 0, 120, '…'),
            'service' => $f->service?->name,
            'patient' => $f->patient ? ['patient_code' => $f->patient->patient_code, 'masked_name' => Mask::name($f->patient->first_name, $f->patient->last_name, $f->patient->middle_name)] : null,
            'status' => $f->status,
            'response' => $f->response,
            'handled_by' => $detail ? $f->handler?->full_name : null,
            'responded_at' => $f->responded_at?->toIso8601String(),
            'created_at' => $f->created_at?->toIso8601String(),
        ];
    }
}
