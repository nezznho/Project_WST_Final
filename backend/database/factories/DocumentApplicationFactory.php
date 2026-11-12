<?php

namespace Database\Factories;

use App\Models\DocumentApplication;
use Illuminate\Database\Eloquent\Factories\Factory;
use Illuminate\Support\Str;

/**
 * @extends Factory<DocumentApplication>
 */
class DocumentApplicationFactory extends Factory
{
    public function definition(): array
    {
        return [
            'reference_no' => 'DOC-'.now()->format('ym').'-'.Str::upper(Str::random(6)),
            'applicant_name' => fake()->name(),
            'document_type' => 'medical_certificate',
            'status' => 'pending',
            'submitted_at' => now()->subDays(fake()->numberBetween(0, 10)),
        ];
    }
}
