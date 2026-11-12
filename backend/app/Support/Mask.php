<?php

namespace App\Support;

/**
 * Data Privacy Act (RA 10173) helpers: mask personal data shown in lists.
 * Full values are only shown on the (audit-logged) patient profile page.
 */
class Mask
{
    /** Juan / Santos / Dela Cruz -> "J*** D** S." */
    public static function name(?string $first, ?string $last, ?string $middle = null): string
    {
        $parts = [];
        if ($first) {
            $parts[] = mb_strtoupper(mb_substr(trim($first), 0, 1)).'***';
        }
        if ($last) {
            $parts[] = mb_strtoupper(mb_substr(trim($last), 0, 1)).'**';
        }
        if ($middle) {
            $parts[] = mb_strtoupper(mb_substr(trim($middle), 0, 1)).'.';
        }

        return implode(' ', $parts);
    }

    /** 09171234567 -> "09** *** 4567" */
    public static function phone(?string $phone): ?string
    {
        if (! $phone) {
            return null;
        }
        $digits = preg_replace('/\D/', '', $phone);

        return strlen($digits) < 6 ? '***' : substr($digits, 0, 2).'** *** '.substr($digits, -4);
    }

    /** juan.delacruz@gmail.com -> "j***@gmail.com" */
    public static function email(?string $email): ?string
    {
        if (! $email || ! str_contains($email, '@')) {
            return $email ? '***' : null;
        }
        [$local, $domain] = explode('@', $email, 2);

        return mb_substr($local, 0, 1).'***@'.$domain;
    }

    /** Any identifier: keep the last 4 characters. */
    public static function tail(?string $value, int $visible = 4): ?string
    {
        if (! $value) {
            return null;
        }

        return str_repeat('*', max(strlen($value) - $visible, 3)).substr($value, -$visible);
    }
}
