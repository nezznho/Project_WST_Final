<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Http\Resources\Admin\AuditLogResource;
use App\Models\AuditLog;
use App\Models\LoginActivity;
use App\Services\AuditLogger;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Http\Resources\Json\AnonymousResourceCollection;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * Audit Trail: READ-ONLY. There are no endpoints to edit or delete audit logs.
 */
class AuditController extends Controller
{
    /** GET /admin/audit-logs?user_id=&action=&module=&from=&to=&ip_address= */
    public function index(Request $request): AnonymousResourceCollection
    {
        return AuditLogResource::collection($this->filtered($request)->paginate());
    }

    /** GET /admin/audit-logs/{id}  (includes old/new values for the diff viewer) */
    public function show(AuditLog $auditLog): AuditLogResource
    {
        return new AuditLogResource($auditLog->load('user:id,first_name,middle_name,last_name,suffix'));
    }

    /** GET /admin/audit-logs/filters  (distinct actions and modules for the filter dropdowns) */
    public function filters(): JsonResponse
    {
        return response()->json(['data' => [
            'actions' => AuditLog::distinct()->orderBy('action')->pluck('action'),
            'modules' => AuditLog::distinct()->orderBy('module')->pluck('module'),
        ]]);
    }

    /** GET /admin/audit-logs/export  (CSV with the current filters; the export itself is logged) */
    public function export(Request $request, AuditLogger $audit): StreamedResponse
    {
        abort_unless($request->user()->can('audit.export'), 403);
        $query = $this->filtered($request)->query();

        $audit->log('exported', 'audit', null, [], ['filters' => $request->except('page')], 'Exported audit trail (csv)');

        return response()->streamDownload(function () use ($query) {
            $out = fopen('php://output', 'w');
            fputcsv($out, ['ID', 'Date/time', 'User', 'Action', 'Module', 'Description', 'Subject', 'IP address']);
            $query->chunk(500, function ($logs) use ($out) {
                foreach ($logs as $log) {
                    fputcsv($out, [
                        $log->id, $log->created_at->format('Y-m-d H:i:s'), $log->user?->full_name ?? 'System',
                        $log->action, $log->module, $log->description,
                        $log->auditable_type ? class_basename($log->auditable_type).' #'.$log->auditable_id : '',
                        $log->ip_address,
                    ]);
                }
            });
            fclose($out);
        }, 'healthup-audit-trail-'.now()->format('Ymd-His').'.csv', ['Content-Type' => 'text/csv']);
    }

    /** GET /admin/login-activities?status=&from=&to=&search= */
    public function loginActivities(Request $request): JsonResponse
    {
        $page = ListQuery::for(LoginActivity::query()->with('user:id,first_name,middle_name,last_name,suffix'), $request)
            ->search(['email_attempted', 'ip_address'])
            ->filter('status')
            ->filter('user_id')
            ->dateRange('created_at')
            ->sort(['created_at' => 'created_at', 'status' => 'status'], 'created_at')
            ->paginate();

        $page->getCollection()->transform(fn (LoginActivity $a) => [
            'id' => $a->id,
            'user' => $a->user ? ['id' => $a->user->id, 'name' => $a->user->full_name] : null,
            'email_attempted' => $a->email_attempted,
            'ip_address' => $a->ip_address,
            'user_agent' => $a->user_agent,
            'status' => $a->status,
            'failure_reason' => $a->failure_reason,
            'created_at' => $a->created_at?->toIso8601String(),
        ]);

        return response()->json($page);
    }

    private function filtered(Request $request): ListQuery
    {
        return ListQuery::for(AuditLog::query()->with('user:id,first_name,middle_name,last_name,suffix'), $request)
            ->search(['description', 'action', 'module'])
            ->filter('user_id')
            ->filter('action')
            ->filter('module')
            ->filter('ip_address')
            ->dateRange('created_at')
            ->sort(['created_at' => 'created_at', 'action' => 'action', 'module' => 'module'], 'created_at');
    }
}
