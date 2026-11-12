<?php

namespace App\Http\Controllers\Api\V1\Admin;

use App\Http\Controllers\Controller;
use App\Models\SystemSetting;
use App\Services\AuditLogger;
use App\Services\SettingsService;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;

/**
 * System Configuration. Settings are cached by SettingsService; every
 * update busts the cache and is written to the audit trail.
 */
class SettingController extends Controller
{
    public function __construct(private readonly SettingsService $settings, private readonly AuditLogger $audit) {}

    /** GET /admin/settings */
    public function index(): JsonResponse
    {
        $groups = SystemSetting::orderBy('group')->orderBy('id')->get()
            ->groupBy('group')
            ->map(fn ($rows) => $rows->map(fn (SystemSetting $s) => [
                'key' => $s->key, 'value' => $s->value, 'type' => $s->type, 'description' => $s->description,
            ])->values());

        return response()->json(['data' => $groups, 'meta' => [
            'logo_url' => $this->settings->get('general.logo_path') ? url('/branding/logo').'?v='.md5((string) $this->settings->get('general.logo_path')) : null,
        ]]);
    }

    /** PUT /admin/settings/{group} */
    public function update(Request $request, string $group): JsonResponse
    {
        $rules = $this->rules();
        abort_unless(isset($rules[$group]), 404, 'Unknown settings group.');

        $data = $request->validate($rules[$group]);
        $old = collect($this->settings->all()[$group] ?? [])->only(array_keys($data))->all();

        $this->settings->update($group, $data);
        $this->audit->log('updated', 'settings', null, $old, $data, 'Updated '.$group.' settings');

        return $this->index();
    }

    /** POST /admin/settings/logo  (multipart: logo) */
    public function uploadLogo(Request $request): JsonResponse
    {
        $request->validate(['logo' => ['required', 'image', 'mimes:png,jpg,jpeg,webp', 'max:1024', 'dimensions:max_width=2000,max_height=2000']]);

        $old = $this->settings->get('general.logo_path');
        $path = $request->file('logo')->store('branding', 'public');
        if ($old && $old !== $path) {
            Storage::disk('public')->delete($old);
        }

        $this->settings->update('general', ['logo_path' => $path]);
        $this->audit->log('updated', 'settings', null, ['logo_path' => $old], ['logo_path' => $path], 'Uploaded MHO logo');

        return $this->index();
    }

    private function rules(): array
    {
        return [
            'general' => [
                'mho_name' => ['required', 'string', 'max:255'],
                'mho_address' => ['required', 'string', 'max:255'],
                'mho_contact' => ['nullable', 'string', 'max:100'],
                'mho_email' => ['nullable', 'email', 'max:255'],
                'office_hours' => ['required', 'array'],
                'office_hours.days' => ['required', 'array', 'min:1'],
                'office_hours.days.*' => [Rule::in(['mon', 'tue', 'wed', 'thu', 'fri', 'sat', 'sun'])],
                'office_hours.open' => ['required', 'date_format:H:i'],
                'office_hours.close' => ['required', 'date_format:H:i', 'after:office_hours.open'],
            ],
            'security' => [
                'session_timeout_minutes' => ['required', 'integer', 'min:5', 'max:1440'],
                'max_login_attempts' => ['required', 'integer', 'min:3', 'max:20'],
                'lockout_minutes' => ['required', 'integer', 'min:1', 'max:1440'],
                'password_min_length' => ['required', 'integer', 'min:8', 'max:64'],
                'password_require_mixed_case' => ['required', 'boolean'],
                'password_require_numbers' => ['required', 'boolean'],
                'password_require_symbols' => ['required', 'boolean'],
            ],
            'appointments' => [
                'lead_time_days' => ['required', 'integer', 'min:0', 'max:60'],
                'cancellation_window_hours' => ['required', 'integer', 'min:0', 'max:168'],
            ],
            'maintenance' => [
                'maintenance_mode' => ['required', 'boolean'],
                'maintenance_message' => ['required', 'string', 'max:500'],
            ],
        ];
    }
}
