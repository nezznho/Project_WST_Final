<?php

namespace Database\Seeders;

use App\Models\Patient;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * ~200 patients registered over the last 6 months.
 *  - most are verified, ~15 are pending verification, a few were rejected
 *  - ~25 are linked to a citizen portal account
 */
class PatientSeeder extends Seeder
{
    public function run(int $count = 200): void
    {
        $registrars = User::where('user_type', User::TYPE_STAFF)->pluck('id')->all();
        $citizenPassword = Hash::make('Citizen@2026');
        $perYear = [];

        for ($i = 0; $i < $count; $i++) {
            // More registrations in recent months, so the trend chart goes up
            $daysAgo = (int) floor(180 * (1 - sqrt(fake()->randomFloat(4, 0, 1))));
            $registeredAt = now()->subDays($daysAgo)->setTime(fake()->numberBetween(8, 16), fake()->numberBetween(0, 59));

            $year = (int) $registeredAt->format('Y');
            $perYear[$year] = ($perYear[$year] ?? 0) + 1;

            $status = match (true) {
                $daysAgo <= 10 && fake()->boolean(55) => 'pending',
                fake()->boolean(3) => 'rejected',
                default => 'verified',
            };

            $patient = Patient::factory()->make([
                'patient_code' => sprintf('HUP-%d-%06d', $year, $perYear[$year]),
                'registration_status' => $status,
                'verified_at' => $status === 'verified' ? $registeredAt->copy()->addHours(fake()->numberBetween(2, 48)) : null,
                'verification_remarks' => $status === 'rejected' ? 'Duplicate registration / incomplete information' : null,
                'registered_by' => $status === 'pending' ? null : fake()->randomElement($registrars),
                'created_at' => $registeredAt,
                'updated_at' => $registeredAt,
            ]);

            // Some online registrants have a citizen account
            if ($status !== 'rejected' && fake()->boolean(13)) {
                $username = Str::lower(Str::ascii(Str::before($patient->first_name, ' ').str_replace(' ', '', $patient->last_name))).$i;
                $user = User::create([
                    'first_name' => $patient->first_name,
                    'middle_name' => $patient->middle_name,
                    'last_name' => $patient->last_name,
                    'email' => $patient->email ?? $username.'@example.com',
                    'username' => $username,
                    'password' => $citizenPassword,
                    'contact_number' => $patient->contact_number,
                    'user_type' => User::TYPE_CITIZEN,
                    'status' => User::STATUS_ACTIVE,
                ]);
                $user->assignRole('citizen');
                $patient->user_id = $user->id;
            }

            $patient->save();
        }
    }
}
