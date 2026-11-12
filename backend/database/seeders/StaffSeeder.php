<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\User;
use Database\Factories\Concerns\FilipinoNames;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * Two or three staff accounts per department. Staff of TB-DOTS and
 * RTI/STI/HIV get programs.view_confidential as a direct permission
 * (an example of department-based permissions).
 * Demo password for every seeded staff account: Staff@2026
 */
class StaffSeeder extends Seeder
{
    use FilipinoNames;

    private const POSITIONS = [
        'OPD' => ['Municipal Health Officer', 'Nurse II', 'Nurse I'],
        'LAB' => ['Medical Technologist II', 'Medical Technologist I'],
        'RAB' => ['Nurse I', 'Midwife II'],
        'TBD' => ['TB-DOTS Coordinator', 'Nurse I'],
        'RSH' => ['Social Hygiene Clinic Nurse', 'Medical Technologist I'],
        'IMM' => ['EPI Coordinator', 'Midwife II', 'Midwife I'],
        'MAT' => ['Midwife III', 'Midwife II'],
        'FPL' => ['Family Planning Coordinator', 'Midwife I'],
        'CHH' => ['Nurse II', 'Midwife I'],
        'NUT' => ['Nutritionist-Dietitian', 'Barangay Nutrition Scholar Coordinator'],
        'DEN' => ['Dentist II', 'Dental Aide'],
        'SAN' => ['Sanitary Inspector II', 'Sanitary Inspector I'],
        'MLG' => ['Medico-Legal Officer', 'Nurse I'],
        'REC' => ['Records Officer', 'Administrative Aide'],
    ];

    public function run(): void
    {
        $password = Hash::make('Staff@2026');
        $sequence = 1;

        foreach (Department::all() as $department) {
            foreach (self::POSITIONS[$department->code] ?? ['Staff'] as $position) {
                $sex = fake()->randomElement(['male', 'female']);
                $first = $this->filipinoFirstName($sex);
                $last = $this->filipinoSurname();
                $username = Str::lower(Str::ascii(Str::before($first, ' ').'.'.str_replace(' ', '', $last))).$sequence;

                $user = User::create([
                    'first_name' => $first,
                    'middle_name' => $this->filipinoSurname(),
                    'last_name' => $last,
                    'email' => $username.'@healthup.local',
                    'username' => $username,
                    'password' => $password,
                    'contact_number' => $this->mobileNumber(),
                    'user_type' => User::TYPE_STAFF,
                    'department_id' => $department->id,
                    'position' => $position,
                    'employee_id' => 'MHO-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT),
                    'status' => $sequence % 17 === 0 ? User::STATUS_INACTIVE : User::STATUS_ACTIVE,
                    'last_login_at' => now()->subHours(fake()->numberBetween(1, 400)),
                    'email_verified_at' => now(),
                ]);
                $user->assignRole('staff');

                if (in_array($department->code, ['TBD', 'RSH'], true)) {
                    $user->givePermissionTo('programs.view_confidential');
                }

                $sequence++;
            }
        }

        // A second Super Admin so the "last active Super Admin" rule can be demonstrated
        $admin = User::create([
            'first_name' => 'Rosario', 'middle_name' => 'Lumbres', 'last_name' => 'Villanueva',
            'email' => 'rvillanueva@healthup.local', 'username' => 'rvillanueva', 'password' => $password,
            'user_type' => User::TYPE_SUPER_ADMIN, 'department_id' => Department::where('code', 'REC')->value('id'),
            'position' => 'Administrative Officer IV', 'employee_id' => 'MHO-'.str_pad((string) $sequence, 4, '0', STR_PAD_LEFT),
            'status' => User::STATUS_ACTIVE, 'email_verified_at' => now(),
        ]);
        $admin->assignRole('super_admin');
    }
}
