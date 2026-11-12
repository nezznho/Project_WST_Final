<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A login attempt (success / failed) or a logout.
 */
class LoginActivity extends Model
{
    public const UPDATED_AT = null;

    public const STATUS_SUCCESS = 'success';
    public const STATUS_FAILED = 'failed';
    public const STATUS_LOGOUT = 'logout';

    protected $fillable = ['user_id', 'email_attempted', 'ip_address', 'user_agent', 'status', 'failure_reason'];

    protected function casts(): array
    {
        return ['created_at' => 'datetime'];
    }

    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class)->withTrashed();
    }
}
