<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Appointment extends Model
{
    use Auditable, HasFactory;

    protected string $auditModule = 'appointments';

    protected $fillable = [
        'reference_no', 'patient_id', 'healthcare_service_id', 'assigned_staff_id', 'scheduled_date',
        'scheduled_time', 'status', 'source', 'remarks', 'cancellation_reason', 'cancelled_by', 'cancelled_at',
    ];

    protected function casts(): array
    {
        return ['scheduled_date' => 'date', 'cancelled_at' => 'datetime'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class)->withTrashed();
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(HealthcareService::class, 'healthcare_service_id');
    }

    public function assignedStaff(): BelongsTo
    {
        return $this->belongsTo(User::class, 'assigned_staff_id')->withTrashed();
    }

    public function cancelledBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'cancelled_by')->withTrashed();
    }
}
