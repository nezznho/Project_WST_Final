<?php

namespace Database\Factories;

use App\Models\Consultation;
use App\Models\Department;
use App\Models\Patient;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Consultation>
 */
class ConsultationFactory extends Factory
{
    public function definition(): array
    {
        return [
            'patient_id' => Patient::factory(),
            'department_id' => Department::factory(),
            'consultation_date' => fake()->dateTimeBetween('-6 months'),
            'chief_complaint' => fake()->randomElement(['Fever', 'Cough and colds', 'Headache', 'Body pain', 'Follow-up check', 'Hypertension check']),
            'diagnosis' => fake()->randomElement(['Acute upper respiratory infection', 'Hypertension stage 1', 'Gastroenteritis', 'Tension headache']),
            'is_confidential' => false,
            'status' => 'completed',
        ];
    }

    public function confidential(): static
    {
        return $this->state(['is_confidential' => true]);
    }
}
