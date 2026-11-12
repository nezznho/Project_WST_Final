<?php

namespace Database\Factories;

use App\Models\Feedback;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Feedback>
 */
class FeedbackFactory extends Factory
{
    public function definition(): array
    {
        return [
            'type' => 'rating',
            'rating' => fake()->numberBetween(3, 5),
            'subject' => 'Service feedback',
            'message' => fake()->sentence(12),
            'status' => 'new',
        ];
    }
}
