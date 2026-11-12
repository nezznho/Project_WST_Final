<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

class DocumentApplication extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected string $auditModule = 'documents';

    /** Statuses that mean the application is finished. */
    public const CLOSED_STATUSES = ['released', 'rejected'];

    protected $fillable = [
        'reference_no', 'applicant_patient_id', 'healthcare_service_id', 'applicant_name', 'document_type',
        'status', 'submitted_at', 'processed_by', 'approved_by', 'released_at', 'remarks',
    ];

    protected function casts(): array
    {
        return ['submitted_at' => 'datetime', 'released_at' => 'datetime'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class, 'applicant_patient_id')->withTrashed();
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(HealthcareService::class, 'healthcare_service_id');
    }

    public function processor(): BelongsTo
    {
        return $this->belongsTo(User::class, 'processed_by')->withTrashed();
    }

    public function approver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'approved_by')->withTrashed();
    }

    public function logs(): HasMany
    {
        return $this->hasMany(DocumentApplicationLog::class)->orderBy('created_at');
    }

    public function files(): HasMany
    {
        return $this->hasMany(DocumentApplicationFile::class);
    }

    /** Due date = submitted_at + service processing_days (null when not configured). */
    protected function dueAt(): Attribute
    {
        return Attribute::get(function () {
            $days = $this->service?->processing_days;

            return $days ? $this->submitted_at->copy()->addDays($days) : null;
        });
    }

    protected function isOverdue(): Attribute
    {
        return Attribute::get(fn () => ! in_array($this->status, self::CLOSED_STATUSES, true)
            && $this->due_at !== null && $this->due_at->isPast());
    }

    /** Open applications past their service's processing_days (works in SQL on MySQL and SQLite). */
    public function scopeOverdue(Builder $query): Builder
    {
        $driver = $query->getConnection()->getDriverName();
        $dueExpr = $driver === 'sqlite'
            ? "datetime(document_applications.submitted_at, '+' || healthcare_services.processing_days || ' days')"
            : 'DATE_ADD(document_applications.submitted_at, INTERVAL healthcare_services.processing_days DAY)';

        return $query
            ->whereNotIn('document_applications.status', self::CLOSED_STATUSES)
            ->whereRaw(
                "exists (select 1 from healthcare_services where healthcare_services.id = document_applications.healthcare_service_id
                 and healthcare_services.processing_days is not null and {$dueExpr} < ?)",
                [now()->format('Y-m-d H:i:s')],
            );
    }
}
