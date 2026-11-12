<?php

namespace Database\Seeders;

use App\Models\Department;
use Illuminate\Database\Seeder;

class DepartmentSeeder extends Seeder
{
    /** code => [name, description] */
    public const DEPARTMENTS = [
        'OPD' => ['Outpatient', 'General outpatient consultations'],
        'LAB' => ['Laboratory', 'Clinical laboratory services'],
        'RAB' => ['Rabies Control', 'Animal bite treatment and rabies prevention'],
        'TBD' => ['TB-DOTS', 'Tuberculosis Directly Observed Treatment, Short-course'],
        'RSH' => ['RTI/STI/HIV-AIDS', 'Reproductive tract / sexually transmitted infections and HIV-AIDS services'],
        'IMM' => ['Immunization', 'Expanded Program on Immunization'],
        'MAT' => ['Maternal Health', 'Prenatal, delivery and postnatal care'],
        'FPL' => ['Family Planning', 'Family planning counseling and services'],
        'CHH' => ['Child Health', 'Child health and development services'],
        'NUT' => ['Nutrition', 'Nutrition programs and monitoring'],
        'DEN' => ['Dental', 'Dental health services'],
        'SAN' => ['Sanitation', 'Environmental sanitation and sanitary permits'],
        'MLG' => ['Medico-Legal', 'Medico-legal examinations and certificates'],
        'REC' => ['Records/Admin', 'Records management and administration'],
    ];

    public function run(): void
    {
        foreach (self::DEPARTMENTS as $code => [$name, $description]) {
            Department::updateOrCreate(['code' => $code], [
                'name' => $name,
                'description' => $description,
                'is_active' => true,
            ]);
        }
    }
}
