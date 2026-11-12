<?php

namespace Database\Factories;

use App\Models\Patient;
use Database\Factories\Concerns\FilipinoNames;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Patient>
 */
class PatientFactory extends Factory
{
    use FilipinoNames;

    private static int $sequence = 0;

    public function definition(): array
    {
        $sex = fake()->randomElement(['male', 'female']);
        $first = $this->filipinoFirstName($sex);
        $last = $this->filipinoSurname();

        return [
            'patient_code' => 'HUP-'.now()->year.'-'.str_pad((string) (++self::$sequence + fake()->unique()->numberBetween(100000, 899999)), 6, '0', STR_PAD_LEFT),
            'first_name' => $first,
            'middle_name' => fake()->optional(0.8)->randomElement(static::$surnames),
            'last_name' => $last,
            'suffix' => $sex === 'male' ? fake()->optional(0.05)->randomElement(['Jr.', 'Sr.', 'III']) : null,
            'sex' => $sex,
            'birthdate' => fake()->dateTimeBetween('-85 years', '-1 month')->format('Y-m-d'),
            'civil_status' => fake()->randomElement(['single', 'married', 'married', 'widowed', 'separated']),
            'contact_number' => fake()->optional(0.85)->passthrough($this->mobileNumber()),
            'email' => fake()->optional(0.4)->passthrough(strtolower(str_replace(' ', '', $first.'.'.$last)).fake()->numberBetween(1, 999).'@gmail.com'),
            'barangay' => fake()->randomElement(config('healthup.barangays')),
            'purok_street' => 'Purok '.fake()->numberBetween(1, 7),
            'philhealth_no' => fake()->optional(0.6)->numerify('##-#########-#'),
            'registration_status' => 'verified',
            'verified_at' => now(),
        ];
    }

    public function pending(): static
    {
        return $this->state(['registration_status' => 'pending', 'verified_at' => null]);
    }
}
