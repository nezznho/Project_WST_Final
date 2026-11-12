<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasOne;
use Illuminate\Database\Eloquent\SoftDeletes;
use Illuminate\Foundation\Auth\User as Authenticatable;
use Illuminate\Notifications\Notifiable;
use Laravel\Sanctum\HasApiTokens;
use Spatie\Permission\Traits\HasRoles;

/**
 * A HealthUP account. One table serves all three entities:
 *  - super_admin : MHO system administrator
 *  - staff       : MHO personnel, scoped to a department
 *  - citizen     : patient/citizen portal account (linked to a patient record)
 */
class User extends Authenticatable
{
    use Auditable, HasApiTokens, HasFactory, HasRoles, Notifiable, SoftDeletes;

    public const TYPE_SUPER_ADMIN = 'super_admin';
    public const TYPE_STAFF = 'staff';
    public const TYPE_CITIZEN = 'citizen';

    public const STATUS_ACTIVE = 'active';
    public const STATUS_INACTIVE = 'inactive';
    public const STATUS_SUSPENDED = 'suspended';

    /** Module name used in the audit trail. */
    protected string $auditModule = 'users';

    /** Columns that change on every login and would only add noise to the audit trail. */
    protected array $auditExclude = ['last_login_at', 'failed_login_attempts', 'locked_until', 'remember_token'];

    protected $fillable = [
        'first_name', 'middle_name', 'last_name', 'suffix',
        'email', 'username', 'password', 'contact_number',
        'user_type', 'department_id', 'position', 'employee_id', 'status',
        'must_change_password', 'failed_login_attempts', 'locked_until', 'last_login_at',
    ];

    protected $hidden = ['password', 'remember_token'];

    protected function casts(): array
    {
        return [
            'email_verified_at' => 'datetime',
            'last_login_at' => 'datetime',
            'locked_until' => 'datetime',
            'must_change_password' => 'boolean',
            'failed_login_attempts' => 'integer',
            'password' => 'hashed',
        ];
    }

    // ---------------------------------------------------------------- relations

    public function department(): BelongsTo
    {
        return $this->belongsTo(Department::class);
    }

    /** Citizen accounts are linked to one patient record. */
    public function patient(): HasOne
    {
        return $this->hasOne(Patient::class);
    }

    // ---------------------------------------------------------------- accessors

    /** "Juan D. Dela Cruz Jr." */
    protected function fullName(): Attribute
    {
        return Attribute::get(function () {
            $middleInitial = $this->middle_name ? mb_substr($this->middle_name, 0, 1).'.' : null;

            return collect([$this->first_name, $middleInitial, $this->last_name, $this->suffix])
                ->filter()
                ->implode(' ');
        });
    }

    // ---------------------------------------------------------------- helpers

    public function isSuperAdmin(): bool
    {
        return $this->hasRole('super_admin');
    }

    public function isActive(): bool
    {
        return $this->status === self::STATUS_ACTIVE;
    }

    public function isLocked(): bool
    {
        return $this->locked_until !== null && $this->locked_until->isFuture();
    }

    // ---------------------------------------------------------------- scopes

    public function scopeActive(Builder $query): Builder
    {
        return $query->where('status', self::STATUS_ACTIVE);
    }

    public function scopeStaff(Builder $query): Builder
    {
        return $query->where('user_type', self::TYPE_STAFF);
    }
}
