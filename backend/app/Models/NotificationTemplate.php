<?php

namespace App\Models;

use App\Models\Concerns\Auditable;
use Illuminate\Database\Eloquent\Model;

/**
 * Message template with {placeholders}, e.g. "Hi {patient_name}, your appointment is on {appointment_date}."
 */
class NotificationTemplate extends Model
{
    use Auditable;

    protected string $auditModule = 'notifications';

    /** Placeholders the template editor suggests. */
    public const PLACEHOLDERS = [
        '{patient_name}', '{patient_code}', '{appointment_date}', '{appointment_time}', '{service_name}',
        '{reference_no}', '{document_type}', '{status}', '{mho_name}', '{mho_contact}',
    ];

    protected $fillable = ['key', 'channel', 'subject', 'body', 'is_active'];

    protected function casts(): array
    {
        return ['is_active' => 'boolean'];
    }

    /** Replace {placeholders} with values. */
    public function render(array $values): array
    {
        $replace = collect($values)->mapWithKeys(fn ($v, $k) => ['{'.trim($k, '{}').'}' => $v])->all();

        return [
            'subject' => $this->subject ? strtr($this->subject, $replace) : null,
            'body' => strtr($this->body, $replace),
        ];
    }
}
