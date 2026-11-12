<?php

namespace App\Services;

use App\Models\SystemSetting;
use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Schema;
use Throwable;

/**
 * Reads system settings from the database, cached so we don't query
 * the settings table on every request. The cache is cleared whenever
 * settings are saved (see update()).
 *
 *   $settings->get('security.max_login_attempts', 5);
 */
class SettingsService
{
    public const CACHE_KEY = 'system_settings.all';

    /** Get one setting using "group.key" notation. */
    public function get(string $path, mixed $default = null): mixed
    {
        return data_get($this->all(), $path, $default);
    }

    /** All settings as [group => [key => value]]. */
    public function all(): array
    {
        try {
            return Cache::rememberForever(self::CACHE_KEY, function () {
                if (! Schema::hasTable('system_settings')) {
                    return [];
                }

                return SystemSetting::query()
                    ->get(['group', 'key', 'value'])
                    ->groupBy('group')
                    ->map(fn ($rows) => $rows->pluck('value', 'key')->all())
                    ->all();
            });
        } catch (Throwable) {
            // e.g. database not migrated yet; callers fall back to their defaults
            return [];
        }
    }

    /** Save several keys of one group and bust the cache. */
    public function update(string $group, array $values): void
    {
        foreach ($values as $key => $value) {
            SystemSetting::query()->updateOrCreate(['group' => $group, 'key' => $key], ['value' => $value]);
        }

        $this->flush();
    }

    public function flush(): void
    {
        Cache::forget(self::CACHE_KEY);
    }
}
