<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * Enrollment of a patient in a health program (rabies, TB, immunization, ...).
 * Program-specific data lives in the encrypted `details` JSON for now.
 */
class ProgramRecord extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected string $auditModule = 'programs';

    protected $fillable = [
        'patient_id', 'program', 'department_id', 'status', 'enrolled_at',
        'next_follow_up', 'is_confidential', 'details',
    ];

    protected $hidden = ['details'];

    protected function casts(): array
    {
        return [
            'enrolled_at' => 'date',
            'next_follow_up' => 'date',
            'is_confidential' => 'boolean',
            'details' => 'encrypted:array',
        ];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class)->withTrashed();
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }
}
