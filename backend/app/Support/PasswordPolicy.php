<?php

namespace App\Support;

use App\Services\SettingsService;
use Illuminate\Validation\Rules\Password;

/**
 * Builds Laravel's Password rule from the "security" settings group,
 * so the Super Admin can change the policy without touching code.
 */
class PasswordPolicy
{
    public static function rule(): Password
    {
        $settings = app(SettingsService::class);

        $rule = Password::min((int) $settings->get('security.password_min_length', 8));

        if ($settings->get('security.password_require_mixed_case', true)) {
            $rule->mixedCase();
        }
        if ($settings->get('security.password_require_numbers', true)) {
            $rule->numbers();
        }
        if ($settings->get('security.password_require_symbols', false)) {
            $rule->symbols();
        }

        return $rule;
    }
}
