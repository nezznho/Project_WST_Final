<?php

namespace App\Models\Concerns;

use App\Services\AuditLogger;
use Illuminate\Database\Eloquent\Model;

/**
 * Add this trait to a model to record create / update / delete / restore
 * events in the audit trail automatically.
 *
 * Optional properties on the model:
 *   protected string $auditModule  = 'staff';          // module label in the audit trail
 *   protected array  $auditExclude = ['last_login_at']; // columns that never trigger a log
 *
 * Sensitive values (passwords, diagnoses, lab results, PhilHealth no.)
 * are redacted by AuditLogger before they are stored.
 */
trait Auditable
{
    public static function bootAuditable(): void
    {
        static::created(function (Model $model) {
            app(AuditLogger::class)->logModelEvent('created', $model, [], $model->auditableAttributes($model->getAttributes()));
        });

        static::updated(function (Model $model) {
            $changes = $model->auditableAttributes($model->getChanges());
            unset($changes['updated_at']);

            if ($changes === []) {
                return; // only excluded/noisy columns changed
            }

            $old = array_intersect_key($model->getOriginal(), $changes);
            $action = array_key_exists('deleted_at', $changes) && $changes['deleted_at'] === null ? 'restored' : 'updated';

            app(AuditLogger::class)->logModelEvent($action, $model, $old, $changes);
        });

        static::deleted(function (Model $model) {
            app(AuditLogger::class)->logModelEvent('deleted', $model, $model->auditableAttributes($model->getOriginal()), []);
        });
    }

    /** Remove excluded columns before logging. */
    public function auditableAttributes(array $attributes): array
    {
        $exclude = property_exists($this, 'auditExclude') ? $this->auditExclude : [];

        return array_diff_key($attributes, array_flip($exclude));
    }

    public function getAuditModule(): string
    {
        return property_exists($this, 'auditModule') ? $this->auditModule : $this->getTable();
    }
}
