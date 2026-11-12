<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * A consultation. `diagnosis` is encrypted and is never exposed to admin endpoints.
 */
class Consultation extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected string $auditModule = 'consultations';

    protected $fillable = [
        'patient_id', 'appointment_id', 'department_id', 'attended_by', 'consultation_date',
        'chief_complaint', 'diagnosis', 'is_confidential', 'status',
    ];

    protected $hidden = ['diagnosis', 'chief_complaint'];

    protected function casts(): array
    {
        return [
            'consultation_date' => 'datetime',
            'diagnosis' => 'encrypted',
            'is_confidential' => 'boolean',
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

    public function attendingStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'attended_by')->withTrashed();
    }

    public function appointment(): BelongsTo
    {
        return $this->belongsTo(Appointment::class);
    }
}
