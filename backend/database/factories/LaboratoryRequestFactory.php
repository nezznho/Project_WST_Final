<?php

namespace Database\Factories;

use App\Models\LaboratoryRequest;
use App\Models\Patient;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<LaboratoryRequest>
 */
class LaboratoryRequestFactory extends Factory
{
    public const TESTS = ['Complete Blood Count', 'Urinalysis', 'Fecalysis', 'Fasting Blood Sugar', 'Lipid Profile', 'Sputum AFB', 'Pregnancy Test', 'Blood Typing', 'HBsAg Screening'];

    public function definition(): array
    {
        return [
            'reference_no' => 'LAB-'.now()->format('ym').'-'.Str::upper(Str::random(6)),
            'patient_id' => Patient::factory(),
            'test_type' => fake()->randomElement(self::TESTS),
            'status' => 'requested',
            'result' => null,
        ];
    }

    public function released(): static
    {
        return $this->state(fn () => [
            'status' => 'released',
            'result' => 'Within normal limits',
            'sample_collected_at' => now()->subDays(2),
            'processing_at' => now()->subDays(2)->addHours(2),
            'result_encoded_at' => now()->subDay(),
            'validated_at' => now()->subDay()->addHours(2),
            'released_at' => now()->subDay()->addHours(4),
        ]);
    }
}
