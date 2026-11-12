<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class Feedback extends Model
{
    use Auditable, HasFactory;

    protected string $auditModule = 'feedback';

    protected $table = 'feedback';

    protected $fillable = [
        'patient_id', 'user_id', 'type', 'healthcare_service_id', 'rating', 'subject', 'message',
        'status', 'response', 'handled_by', 'responded_at',
    ];

    protected function casts(): array
    {
        return ['rating' => 'integer', 'responded_at' => 'datetime'];
    }

    public function patient(): BelongsTo
    {
        return $this->belongsTo(Patient::class)->withTrashed();
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(HealthcareService::class, 'healthcare_service_id');
    }

    public function handler(): BelongsTo
    {
        return $this->belongsTo(User::class, 'handled_by')->withTrashed();
    }
}
