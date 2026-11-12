<?php

namespace Database\Factories;

use App\Models\User;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * @extends Factory<User>
 */
class UserFactory extends Factory
{
    protected static ?string $password;

    public function definition(): array
    {
        $first = fake()->firstName();
        $last = fake()->lastName();

        return [
            'first_name' => $first,
            'middle_name' => fake()->optional()->lastName(),
            'last_name' => $last,
            'email' => fake()->unique()->safeEmail(),
            'username' => Str::lower(Str::ascii($first.'.'.$last)).fake()->unique()->numberBetween(1, 99999),
            'password' => static::$password ??= Hash::make('Password123'),
            'contact_number' => '09'.fake()->numerify('#########'),
            'user_type' => User::TYPE_STAFF,
            'position' => fake()->randomElement(['Nurse', 'Midwife', 'Medical Technologist', 'Sanitary Inspector', 'Physician', 'Dentist', 'Records Officer']),
            'status' => User::STATUS_ACTIVE,
            'email_verified_at' => now(),
            'remember_token' => Str::random(10),
        ];
    }

    public function superAdmin(): static
    {
        return $this->state(['user_type' => User::TYPE_SUPER_ADMIN, 'position' => 'System Administrator'])
            ->afterCreating(fn (User $user) => $user->assignRole('super_admin'));
    }

    public function staff(): static
    {
        return $this->state(['user_type' => User::TYPE_STAFF])
            ->afterCreating(fn (User $user) => $user->assignRole('staff'));
    }

    public function citizen(): static
    {
        return $this->state(['user_type' => User::TYPE_CITIZEN, 'position' => null])
            ->afterCreating(fn (User $user) => $user->assignRole('citizen'));
    }

    public function inactive(): static
    {
        return $this->state(['status' => User::STATUS_INACTIVE]);
    }

    public function mustChangePassword(): static
    {
        return $this->state(['must_change_password' => true]);
    }
}
