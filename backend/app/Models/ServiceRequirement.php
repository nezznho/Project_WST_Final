<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

class ServiceRequirement extends Model
{
    use Auditable;

    protected string $auditModule = 'services';

    protected $fillable = ['healthcare_service_id', 'name', 'description', 'is_mandatory', 'sort_order'];

    protected function casts(): array
    {
        return ['is_mandatory' => 'boolean', 'sort_order' => 'integer'];
    }

    public function service(): BelongsTo
    {
        return $this->belongsTo(HealthcareService::class, 'healthcare_service_id');
    }
}
