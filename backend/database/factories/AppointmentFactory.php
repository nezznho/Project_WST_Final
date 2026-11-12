<?php

namespace Database\Factories;

use App\Models\Appointment;
use App\Models\HealthcareService;
use App\Models\Patient;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<Appointment>
 */
class AppointmentFactory extends Factory
{
    public function definition(): array
    {
        return [
            'reference_no' => 'APT-'.now()->format('ym').'-'.Str::upper(Str::random(6)),
            'patient_id' => Patient::factory(),
            'healthcare_service_id' => HealthcareService::factory(),
            'scheduled_date' => fake()->dateTimeBetween('-1 month', '+1 month')->format('Y-m-d'),
            'scheduled_time' => fake()->randomElement(['08:00', '08:30', '09:00', '10:00', '13:00', '14:00']),
            'status' => 'pending',
            'source' => fake()->randomElement(['online', 'walk_in']),
        ];
    }
}
