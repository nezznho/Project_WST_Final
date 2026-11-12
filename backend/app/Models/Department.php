<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

/**
 * An MHO department / unit (Outpatient, Laboratory, TB-DOTS, ...).
 * Departments are database-driven so the MHO can add or rename units.
 */
class Department extends Model
{
    use Auditable, HasFactory;

    protected string $auditModule = 'departments';

    protected $fillable = ['code', 'name', 'description', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }
}
