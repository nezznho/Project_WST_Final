<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class HealthcareService extends Model
{
    use Auditable, HasFactory;

    protected string $auditModule = 'services';

    protected $fillable = [
        'department_id', 'code', 'name', 'description', 'category', 'is_available',
        'requires_appointment', 'fee', 'processing_days', 'operating_days', 'slots_per_day',
    ];

    protected function casts(): array
    {
        return [
            'is_available' => 'boolean',
            'requires_appointment' => 'boolean',
            'fee' => 'decimal:2',
            'operating_days' => 'array',
            'processing_days' => 'integer',
            'slots_per_day' => 'integer',
        ];
    }

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    public function requirements(): HasMany
    {
        return $this->hasMany(ServiceRequirement::class)->orderBy('sort_order');
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }
}
