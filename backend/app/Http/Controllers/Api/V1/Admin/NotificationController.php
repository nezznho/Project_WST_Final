<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\NotificationLog;
use App\Models\NotificationTemplate;
use App\Support\ListQuery;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

/** Notification templates and the log of sent notifications. */
class NotificationController extends Controller
{
    /** GET /admin/notification-templates */
    public function templates(): JsonResponse
    {
        $templates = NotificationTemplate::orderBy('key')->orderBy('channel')->get()
            ->map(fn (NotificationTemplate $t) => $this->presentTemplate($t));

        return response()->json(['data' => $templates, 'meta' => ['placeholders' => NotificationTemplate::PLACEHOLDERS]]);
    }

    /** PUT /admin/notification-templates/{id}  { subject?, body, is_active } */
    public function updateTemplate(Request $request, NotificationTemplate $template): JsonResponse
    {
        $data = $request->validate([
            'subject' => [$template->channel === 'email' ? 'required' : 'nullable', 'string', 'max:255'],
            'body' => ['required', 'string', $template->channel === 'sms' ? 'max:320' : 'max:5000'],
            'is_active' => ['sometimes', 'boolean'],
        ]);

        $template->update($data);

        return response()->json(['data' => $this->presentTemplate($template)]);
    }

    /** GET /admin/notifications/logs?channel=&status=&from=&to= */
    public function logs(Request $request): JsonResponse
    {
        $page = ListQuery::for(NotificationLog::query(), $request)
            ->search(['recipient', 'template_key', 'subject'])
            ->filter('channel')
            ->filter('status')
            ->dateRange('sent_at')
            ->sort(['sent_at' => 'sent_at', 'channel' => 'channel', 'status' => 'status'], 'sent_at')
            ->paginate();

        $page->getCollection()->transform(fn (NotificationLog $log) => [
            'id' => $log->id,
            'template_key' => $log->template_key,
            'channel' => $log->channel,
            'recipient' => $log->recipient, // stored masked
            'subject' => $log->subject,
            'status' => $log->status,
            'error' => $log->error,
            'sent_at' => $log->sent_at?->toIso8601String(),
        ]);

        return response()->json($page);
    }

    private function presentTemplate(NotificationTemplate $t): array
    {
        return [
            'id' => $t->id,
            'key' => $t->key,
            'channel' => $t->channel,
            'subject' => $t->subject,
            'body' => $t->body,
            'is_active' => $t->is_active,
            'preview' => $t->render([
                'patient_name' => 'Juan Dela Cruz', 'patient_code' => 'HUP-2026-000123', 'appointment_date' => 'Nov 12, 2026',
                'appointment_time' => '9:00 AM', 'service_name' => 'General Consultation', 'reference_no' => 'APT-2611-000045',
                'document_type' => 'Medical Certificate', 'status' => 'approved', 'mho_name' => 'MHO Bongabong', 'mho_contact' => '(043) 000-0000',
            ]),
            'updated_at' => $t->updated_at?->toIso8601String(),
        ];
    }
}
