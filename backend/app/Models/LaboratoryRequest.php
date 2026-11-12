<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A laboratory request moving through the pipeline
 * requested -> sample_collected -> processing -> result_encoded -> validated -> released.
 * `result` is encrypted and never sent to admin endpoints.
 */
class LaboratoryRequest extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected string $auditModule = 'laboratory';

    protected $fillable = [
        'reference_no', 'patient_id', 'requested_by', 'test_type', 'status', 'result',
        'sample_collected_at', 'processing_at', 'result_encoded_at', 'validated_at', 'released_at',
    ];

    protected $hidden = ['result'];

    protected function casts(): array
    {
        return [
            'result' => 'encrypted',
            'sample_collected_at' => 'datetime',
            'processing_at' => 'datetime',
            'result_encoded_at' => 'datetime',
            'validated_at' => 'datetime',
            'released_at' => 'datetime',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class)->withTrashed();
    }

    public function requester(): BelongsTo
    {
        return $this->belongsTo(User::class, 'requested_by')->withTrashed();
    }

    /** Hours from request to release (null while not yet released). */
    protected function turnaroundHours(): Attribute
    {
        return Attribute::get(fn () => $this->released_at
            ? round($this->created_at->diffInMinutes($this->released_at) / 60, 1)
            : null);
    }
}
