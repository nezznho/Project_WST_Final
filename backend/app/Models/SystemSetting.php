<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;

/**
 * A single configurable value, e.g. group "security", key "max_login_attempts".
 * Read settings through App\Services\SettingsService (it caches them).
 */
class SystemSetting extends Model
{
    protected $fillable = ['group', 'key', 'value', 'type', 'description'];

    protected function casts(): array
    {
        return ['value' => 'json'];
    }
}
