<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\DocumentApplication;
use App\Support\Domain;
use App\Support\ListQuery;
use App\Support\Mask;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/**
 * Document Application Monitoring (tracking, timeline, processing time).
 * Uploaded files are listed as metadata only; their contents are never served
 * here, and for medico-legal applications even the file names are hidden.
 */
class DocumentApplicationController extends Controller
{
    /** GET /admin/document-applications?document_type=&status=&from=&to=&overdue=1 */
    public function index(Request $request): JsonResponse
    {
        $query = DocumentApplication::query()->with('service:id,name,processing_days');

        $page = ListQuery::for($query, $request)
            ->search(['reference_no', 'applicant_name'])
            ->filter('document_type')
            ->filter('status')
            ->dateRange('submitted_at')
            ->when('overdue', fn ($q, $v) => filter_var($v, FILTER_VALIDATE_BOOL) ? $q->overdue() : $q)
            ->sort(['submitted_at' => 'submitted_at', 'reference_no' => 'reference_no', 'status' => 'status', 'document_type' => 'document_type'], 'submitted_at')
            ->paginate();

        $page->getCollection()->transform(fn (DocumentApplication $d) => $this->present($d));

        return response()->json($page);
    }

    /** GET /admin/document-applications/{id} */
    public function show(DocumentApplication $documentApplication): JsonResponse
    {
        $d = $documentApplication->load([
            'service:id,name,processing_days,department_id', 'service.department:id,name',
            'logs.changer:id,first_name,middle_name,last_name,suffix',
            'files.requirement:id,name',
            'processor:id,first_name,middle_name,last_name,suffix', 'approver:id,first_name,middle_name,last_name,suffix',
            'patient:id,patient_code',
        ]);
        $medicoLegal = $d->document_type === 'medico_legal';

        return response()->json(['data' => [
            ...$this->present($d),
            'applicant_name' => $medicoLegal ? Mask::name(...$this->splitName($d->applicant_name)) : $d->applicant_name,
            'patient_code' => $d->patient?->patient_code,
            'service' => $d->service ? ['id' => $d->service->id, 'name' => $d->service->name, 'department' => $d->service->department?->name, 'processing_days' => $d->service->processing_days] : null,
            'processed_by' => $d->processor?->full_name,
            'approved_by' => $d->approver?->full_name,
            'remarks' => $medicoLegal ? null : $d->remarks,
            'timeline' => $d->logs->map(fn ($log) => [
                'status' => $log->status,
                'remarks' => $log->remarks,
                'changed_by' => $log->changer?->full_name,
                'at' => $log->created_at->toIso8601String(),
            ]),
            'files' => $d->files->map(fn ($file) => [
                'id' => $file->id,
                'requirement' => $file->requirement?->name,
                'original_name' => $medicoLegal ? null : $file->original_name,
                'uploaded_at' => $file->uploaded_at?->toIso8601String(),
            ]),
            'is_medico_legal' => $medicoLegal,
        ]]);
    }

    /** GET /admin/document-applications/stats */
    public function stats(): JsonResponse
    {
        $rows = DocumentApplication::with('service:id,processing_days')->get(['id', 'healthcare_service_id', 'document_type', 'status', 'submitted_at', 'released_at']);

        $perType = collect(Domain::DOCUMENT_TYPES)->map(function ($label, $type) use ($rows) {
            $items = $rows->where('document_type', $type);
            $released = $items->whereNotNull('released_at');

            return [
                'document_type' => $type,
                'label' => $label,
                'total' => $items->count(),
                'open' => $items->whereNotIn('status', DocumentApplication::CLOSED_STATUSES)->count(),
                'overdue' => $items->filter->is_overdue->count(),
                'processing_days_target' => $items->first()?->service?->processing_days,
                'average_processing_days' => $released->isEmpty() ? null
                    : round($released->avg(fn ($d) => $d->submitted_at->diffInMinutes($d->released_at) / 1440), 1),
            ];
        })->values();

        return response()->json(['data' => [
            'total' => $rows->count(),
            'by_status' => collect(Domain::DOCUMENT_STATUSES)->mapWithKeys(fn ($s) => [$s => $rows->where('status', $s)->count()]),
            'overdue' => $rows->filter->is_overdue->count(),
            'per_type' => $perType,
        ]]);
    }

    private function present(DocumentApplication $d): array
    {
        return [
            'id' => $d->id,
            'reference_no' => $d->reference_no,
            'applicant_name' => Mask::name(...$this->splitName($d->applicant_name)),
            'document_type' => $d->document_type,
            'document_label' => Domain::documentLabel($d->document_type),
            'status' => $d->status,
            'submitted_at' => $d->submitted_at?->toIso8601String(),
            'released_at' => $d->released_at?->toIso8601String(),
            'due_at' => $d->due_at?->toIso8601String(),
            'is_overdue' => $d->is_overdue,
        ];
    }

    /** "Juan Dela Cruz" -> ["Juan", "Dela Cruz"] for masking */
    private function splitName(string $name): array
    {
        $parts = preg_split('/\s+/', trim($name), 2);

        return [$parts[0] ?? '', $parts[1] ?? null];
    }
}
