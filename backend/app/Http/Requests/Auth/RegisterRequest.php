<?php

namespace App\Http\Requests\Auth;

use App\Support\PasswordPolicy;
use Illuminate\Foundation\Http\FormRequest;

/**
 * Validates POST /api/v1/auth/register (public citizen sign-up).
 * Staff and admin accounts are never created here: only the Super Admin creates those.
 */
class RegisterRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        return [
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'email' => ['required', 'email', 'max:255', 'unique:users,email'],
            'username' => ['nullable', 'string', 'min:4', 'max:50', 'regex:/^[A-Za-z0-9._-]+$/', 'unique:users,username'],
            'contact_number' => ['nullable', 'regex:/^09\d{9}$/'],
            // "confirmed" requires a matching password_confirmation field
            'password' => ['required', 'string', 'confirmed', PasswordPolicy::rule()],
        ];
    }

    public function messages(): array
    {
        return [
            'contact_number.regex' => 'Use an 11-digit mobile number starting with 09.',
            'username.regex' => 'Use letters, numbers, dots, dashes or underscores only.',
        ];
    }
}
