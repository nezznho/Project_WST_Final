<?php

namespace Database\Factories;

use App\Models\Department;
use App\Models\Patient;
use App\Models\ProgramRecord;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<ProgramRecord>
 */
class ProgramRecordFactory extends Factory
{
    public function definition(): array
    {
        return [
            'patient_id' => Patient::factory(),
            'program' => 'immunization',
            'department_id' => Department::factory(),
            'status' => 'active',
            'enrolled_at' => fake()->dateTimeBetween('-6 months')->format('Y-m-d'),
            'next_follow_up' => fake()->dateTimeBetween('-1 week', '+1 month')->format('Y-m-d'),
            'is_confidential' => false,
            'details' => ['note' => 'Sample program details'],
        ];
    }
}
