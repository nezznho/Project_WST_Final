<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\HealthcareService;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<HealthcareService>
 */
class HealthcareServiceFactory extends Factory
{
    public function definition(): array
    {
        return [
            'department_id' => Department::factory(),
            'code' => 'SVC-'.Str::upper(Str::random(6)),
            'name' => ucfirst(fake()->words(3, true)),
            'description' => fake()->sentence(),
            'category' => 'consultation',
            'is_available' => true,
            'requires_appointment' => true,
            'fee' => null,
            'processing_days' => null,
            'operating_days' => ['mon', 'tue', 'wed', 'thu', 'fri'],
            'slots_per_day' => 20,
        ];
    }

    public function document(int $processingDays = 3): static
    {
        return $this->state(['category' => 'document', 'processing_days' => $processingDays, 'requires_appointment' => false]);
    }
}
