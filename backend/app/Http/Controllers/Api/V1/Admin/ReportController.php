<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Exports\ReportExport;
use App\Http\Controllers\Controller;
use App\Services\Admin\ReportService;
use App\Services\AuditLogger;
use App\Services\SettingsService;
use Barryvdh\DomPDF\Facade\Pdf;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Maatwebsite\Excel\Excel as ExcelFormat;
use Maatwebsite\Excel\Facades\Excel;
use Symfony\Component\HttpFoundation\Response;

class ReportController extends Controller
{
    public function __construct(
        private readonly ReportService $reports,
        private readonly SettingsService $settings,
        private readonly AuditLogger $audit,
    ) {}

    /** GET /admin/reports  (list of report types) */
    public function index(): JsonResponse
    {
        return response()->json(['data' => collect(ReportService::TYPES)->map(fn ($label, $type) => ['type' => $type, 'label' => $label])->values()]);
    }

    /** GET /admin/reports/{type}?from=&to=&department= */
    public function show(Request $request, string $type): JsonResponse
    {
        return response()->json(['data' => $this->build($request, $type)]);
    }

    /** GET /admin/reports/{type}/export?format=pdf|xlsx|csv&from=&to=&department= */
    public function export(Request $request, string $type): Response
    {
        $format = $request->validate(['format' => ['required', Rule::in(['pdf', 'xlsx', 'csv'])]])['format'];
        $report = $this->build($request, $type);
        $office = $this->office();
        $fileName = sprintf('healthup-%s-%s-to-%s.%s', $type, $report['period']['from'], $report['period']['to'], $format);

        $this->audit->log('exported', 'reports', null, [], [
            'report' => $type, 'format' => $format, 'period' => $report['period'], 'department' => $report['department_id'],
        ], "Exported {$report['title']} ({$format})");

        return match ($format) {
            'pdf' => Pdf::loadView('reports.pdf', ['report' => $report, 'office' => $office, 'generatedBy' => $request->user()->full_name])
                ->setPaper('a4', count($report['columns']) > 6 ? 'landscape' : 'portrait')
                ->setOption('isFontSubsettingEnabled', true) // embed only the glyphs used: much smaller files
                ->download($fileName),
            'xlsx' => Excel::download(new ReportExport($report, $office), $fileName, ExcelFormat::XLSX),
            'csv' => Excel::download(new ReportExport($report, $office, withHeader: false), $fileName, ExcelFormat::CSV),
        };
    }

    private function build(Request $request, string $type): array
    {
        abort_unless(array_key_exists($type, ReportService::TYPES), 404, 'Unknown report type.');
        $data = $request->validate([
            'from' => ['nullable', 'date'],
            'to' => ['nullable', 'date', 'after_or_equal:from'],
            'department' => ['nullable', 'integer', Rule::exists('departments', 'id')],
        ]);

        return $this->reports->build($type, $data['from'] ?? null, $data['to'] ?? null, isset($data['department']) ? (int) $data['department'] : null);
    }

    /** MHO header for PDF / Excel, taken from System Settings. */
    private function office(): array
    {
        $logoPath = $this->settings->get('general.logo_path');
        $logo = null;
        if ($logoPath && Storage::disk('public')->exists($logoPath)) {
            $mime = Storage::disk('public')->mimeType($logoPath);
            $logo = 'data:'.$mime.';base64,'.base64_encode(Storage::disk('public')->get($logoPath));
        }

        return [
            'name' => $this->settings->get('general.mho_name', 'Municipal Health Office of Bongabong'),
            'address' => $this->settings->get('general.mho_address', 'Bongabong, Oriental Mindoro'),
            'contact' => trim($this->settings->get('general.mho_contact', '').'  '.$this->settings->get('general.mho_email', '')),
            'logo' => $logo,
        ];
    }
}
