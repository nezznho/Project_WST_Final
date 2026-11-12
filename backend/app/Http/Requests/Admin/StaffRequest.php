<?php

namespace App\Http\Requests\Admin;

use App\Support\PasswordPolicy;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * Create (POST /admin/staff) and update (PUT /admin/staff/{id}) a personnel account.
 */
class StaffRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can($this->isMethod('post') ? 'staff.create' : 'staff.update');
    }

    public function rules(): array
    {
        $userId = $this->route('staff')?->id;
        $creating = $this->isMethod('post');

        return [
            'first_name' => ['required', 'string', 'max:100'],
            'middle_name' => ['nullable', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:100'],
            'suffix' => ['nullable', 'string', 'max:20'],
            'email' => ['required', 'email', 'max:255', Rule::unique('users')->ignore($userId)],
            'username' => ['required', 'regex:/^[A-Za-z0-9._-]+$/', 'min:4', 'max:50', Rule::unique('users')->ignore($userId)],
            'contact_number' => ['nullable', 'regex:/^09\d{9}$/'],
            'department_id' => ['required', Rule::exists('departments', 'id')->where('is_active', true)],
            'position' => ['required', 'string', 'max:100'],
            'employee_id' => ['nullable', 'string', 'max:50', Rule::unique('users')->ignore($userId)],
            // Any role except the citizen portal role
            'role' => [$creating ? 'required' : 'sometimes', 'string', Rule::exists('roles', 'name')->whereNot('name', 'citizen')],

            'password_mode' => [$creating ? 'required' : 'prohibited', Rule::in(['manual', 'invite'])],
            'password' => [Rule::requiredIf($creating && $this->input('password_mode') === 'manual'), 'nullable', 'string', 'confirmed', PasswordPolicy::rule()],
            'must_change_password' => ['sometimes', 'boolean'],
        ];
    }

    public function messages(): array
    {
        return [
            'contact_number.regex' => 'Use an 11-digit mobile number starting with 09.',
            'username.regex' => 'Use letters, numbers, dots, dashes or underscores only.',
            'department_id.exists' => 'Choose an active department.',
            'role.exists' => 'Choose a valid staff role.',
        ];
    }
}
