<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Casts\Attribute;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * One person in the MHO patient registry, identified by patient_code (HUP-YYYY-000001).
 */
class Patient extends Model
{
    use Auditable, HasFactory, SoftDeletes;

    protected string $auditModule = 'patients';

    protected $fillable = [
        'patient_code', 'user_id', 'first_name', 'middle_name', 'last_name', 'suffix',
        'sex', 'birthdate', 'civil_status', 'contact_number', 'email', 'barangay', 'purok_street',
        'philhealth_no', 'registration_status', 'verification_remarks', 'verified_at', 'registered_by',
    ];

    protected function casts(): array
    {
        return [
            'birthdate' => 'date',
            'verified_at' => 'datetime',
            'philhealth_no' => 'encrypted',
        ];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    public function registeredBy(): BelongsTo
    {
        return $this->belongsTo(User::class, 'registered_by');
    }

    public function appointments(): HasMany
    {
        return $this->hasMany(Appointment::class);
    }

    public function consultations(): HasMany
    {
        return $this->hasMany(Consultation::class);
    }

    public function laboratoryRequests(): HasMany
    {
        return $this->hasMany(LaboratoryRequest::class);
    }

    public function programRecords(): HasMany
    {
        return $this->hasMany(ProgramRecord::class);
    }

    public function documentApplications(): HasMany
    {
        return $this->hasMany(DocumentApplication::class, 'applicant_patient_id');
    }

    public function feedback(): HasMany
    {
        return $this->hasMany(Feedback::class);
    }

    protected function fullName(): Attribute
    {
        return Attribute::get(fn () => collect([$this->first_name, $this->middle_name, $this->last_name, $this->suffix])->filter()->implode(' '));
    }

    protected function age(): Attribute
    {
        return Attribute::get(fn () => $this->birthdate?->age);
    }

    /** Next code for the given year: HUP-2026-000123 */
    public static function nextCode(?int $year = null): string
    {
        $year ??= (int) now()->format('Y');
        $prefix = "HUP-{$year}-";
        $last = static::withTrashed()->where('patient_code', 'like', $prefix.'%')->max('patient_code');
        $next = $last ? ((int) substr($last, -6)) + 1 : 1;

        return $prefix.str_pad((string) $next, 6, '0', STR_PAD_LEFT);
    }
}
