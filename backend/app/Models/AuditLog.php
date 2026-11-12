<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\MorphTo;
use LogicException;

/**
 * One row of the audit trail.
 *
 * Audit logs are APPEND-ONLY: the model refuses updates and deletes,
 * and the API exposes no edit/delete endpoints for them.
 */
class AuditLog extends Model
{
    /** Only created_at exists on this table. */
    public const UPDATED_AT = null;

    protected $fillable = [
        'user_id', 'action', 'module', 'auditable_type', 'auditable_id',
        'description', 'old_values', 'new_values', 'ip_address', 'user_agent',
    ];

    protected function casts(): array
    {
        return [
            'old_values' => 'array',
            'new_values' => 'array',
            'created_at' => 'datetime',
        ];
    }

    protected static function booted(): void
    {
        static::updating(fn () => throw new LogicException('Audit logs are append-only and cannot be edited.'));
        static::deleting(fn () => throw new LogicException('Audit logs are append-only and cannot be deleted.'));
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }

    public function auditable(): MorphTo
    {
        return $this->morphTo();
    }
}
