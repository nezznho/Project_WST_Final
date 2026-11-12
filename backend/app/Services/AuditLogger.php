<?php

namespace App\Services;

use App\Models\AuditLog;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Auth;

/**
 * Central place that writes to the audit trail.
 *
 * Usage:
 *   $audit->log('exported', 'reports', description: 'Exported appointments report (xlsx)');
 *   $audit->log('viewed', 'patients', $patient, description: 'Viewed full patient profile');
 *
 * Model create/update/delete events are logged automatically by the
 * App\Models\Concerns\Auditable trait, which calls logModelEvent().
 */
class AuditLogger
{
    /** Values of these keys are never stored in the audit trail. */
    public const REDACTED_KEYS = [
        'password', 'password_confirmation', 'current_password', 'remember_token',
        'philhealth_no', 'diagnosis', 'result', 'details', 'two_factor_secret',
    ];

    public const REDACTED = '[REDACTED]';

    /** Lets seeders turn logging off so a fresh install doesn't start with thousands of rows. */
    private static bool $enabled = true;

    public function __construct(private readonly Request $request) {}

    public function log(
        string $action,
        string $module,
        ?Model $subject = null,
        array $oldValues = [],
        array $newValues = [],
        ?string $description = null,
        ?int $userId = null,
    ): ?AuditLog {
        if (! self::$enabled) {
            return null;
        }

        return AuditLog::create([
            'user_id' => $userId ?? Auth::id(),
            'action' => $action,
            'module' => $module,
            'auditable_type' => $subject?->getMorphClass(),
            'auditable_id' => $subject?->getKey(),
            'description' => $description,
            'old_values' => $oldValues ? $this->redact($oldValues) : null,
            'new_values' => $newValues ? $this->redact($newValues) : null,
            'ip_address' => $this->request->ip(),
            'user_agent' => mb_substr((string) $this->request->userAgent(), 0, 1000) ?: null,
        ]);
    }

    /** Called by the Auditable trait. */
    public function logModelEvent(string $action, Model $model, array $old, array $new): ?AuditLog
    {
        $module = method_exists($model, 'getAuditModule') ? $model->getAuditModule() : $model->getTable();
        $label = class_basename($model).' #'.$model->getKey();

        return $this->log($action, $module, $model, $old, $new, ucfirst($action).' '.$label);
    }

    /** Replace sensitive values (at any depth) with "[REDACTED]". */
    public function redact(array $values): array
    {
        foreach ($values as $key => $value) {
            if (in_array(strtolower((string) $key), self::REDACTED_KEYS, true)) {
                $values[$key] = self::REDACTED;
            } elseif (is_array($value)) {
                $values[$key] = $this->redact($value);
            }
        }

        return $values;
    }

    public static function disable(): void
    {
        self::$enabled = false;
    }

    public static function enable(): void
    {
        self::$enabled = true;
    }

    /** Run a callback with audit logging turned off (used by seeders). */
    public static function withoutLogging(callable $callback): mixed
    {
        $previous = self::$enabled;
        self::$enabled = false;

        try {
            return $callback();
        } finally {
            self::$enabled = $previous;
        }
    }
}
