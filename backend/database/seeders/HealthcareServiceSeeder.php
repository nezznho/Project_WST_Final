<?php

namespace Database\Seeders;

use App\Models\Department;
use App\Models\HealthcareService;
use Illuminate\Database\Seeder;

/**
 * Starter service catalog. Fees, processing days, slots and requirements are
 * PLACEHOLDERS to be validated with MHO Bongabong; edit them in Healthcare Services.
 */
class HealthcareServiceSeeder extends Seeder
{
    private const WEEKDAYS = ['mon', 'tue', 'wed', 'thu', 'fri'];

    public function run(): void
    {
        // dept, code, name, category, requires_appointment, fee, processing_days, slots, operating_days, requirements
        $services = [
            ['OPD', 'OPD-CONS', 'General Consultation', 'consultation', true, null, null, 40, null, ['Valid ID or Barangay Certificate']],
            ['OPD', 'OPD-BP', 'Blood Pressure Monitoring', 'consultation', false, null, null, null, null, []],
            ['LAB', 'LAB-CBC', 'Complete Blood Count', 'laboratory', true, 150, 1, 30, null, ['Laboratory request from physician']],
            ['LAB', 'LAB-UA', 'Urinalysis', 'laboratory', true, 80, 1, 30, null, ['Laboratory request from physician', 'Clean-catch urine sample']],
            ['LAB', 'LAB-FBS', 'Fasting Blood Sugar', 'laboratory', true, 100, 1, 20, null, ['Laboratory request from physician', '8 to 10 hours fasting']],
            ['LAB', 'LAB-AFB', 'Sputum AFB Smear', 'laboratory', true, null, 2, 15, null, ['Laboratory request from physician']],
            ['RAB', 'RAB-ABT', 'Animal Bite Treatment', 'program', false, null, null, 25, null, ['Valid ID']],
            ['TBD', 'TB-DOTS', 'TB-DOTS Enrollment', 'program', true, null, null, 10, null, ['Physician referral', 'Sputum test result']],
            ['RSH', 'RSH-HCT', 'HIV Counseling and Testing', 'program', true, null, null, 10, null, ['Signed informed consent']],
            ['IMM', 'IMM-EPI', 'Routine Immunization', 'program', true, null, null, 30, ['wed'], ['Child immunization record / baby book']],
            ['MAT', 'MAT-PNC', 'Prenatal Check-up', 'program', true, null, null, 25, ['tue', 'thu'], ['Mother and child book']],
            ['FPL', 'FPL-CNS', 'Family Planning Counseling', 'program', true, null, null, 15, null, []],
            ['CHH', 'CHH-WCC', 'Well-Child Check-up', 'program', true, null, null, 20, null, ['Child immunization record / baby book']],
            ['NUT', 'NUT-OPT', 'Nutrition Assessment', 'program', false, null, null, 20, null, []],
            ['DEN', 'DEN-CHK', 'Dental Check-up', 'consultation', true, null, null, 15, null, []],
            ['DEN', 'DEN-EXT', 'Tooth Extraction', 'consultation', true, null, null, 10, ['mon', 'wed', 'fri'], ['Dental check-up record']],
            ['SAN', 'SAN-PRM', 'Sanitary Permit', 'document', false, 300, 5, null, null, ['Business permit application', 'Health certificates of food handlers', 'Water analysis result']],
            ['SAN', 'SAN-HC', 'Health Certificate', 'document', false, 100, 3, null, null, ['Valid ID', 'Chest X-ray result', 'Stool examination result']],
            ['MLG', 'MLG-CERT', 'Medico-Legal Certificate', 'document', false, null, 3, null, null, ['Police blotter or request letter', 'Valid ID']],
            ['REC', 'REC-MC', 'Medical Certificate', 'document', false, 50, 1, null, null, ['Valid ID', 'Consultation record']],
            ['REC', 'REC-DTH', 'Death Certificate (MHO part)', 'document', false, null, 2, null, null, ['Certificate of death form', 'Valid ID of informant']],
            ['REC', 'REC-EXH', 'Exhumation Permit (MHO part)', 'document', false, null, 5, null, null, ['Request letter', 'Death certificate copy', 'Barangay clearance']],
            ['REC', 'REC-CAD', 'Cadaver Transfer (MHO part)', 'document', false, null, 2, null, null, ['Death certificate copy', 'Transfer request letter']],
        ];

        $departments = Department::pluck('id', 'code');

        foreach ($services as [$dept, $code, $name, $category, $appointment, $fee, $days, $slots, $operatingDays, $requirements]) {
            $service = HealthcareService::updateOrCreate(['code' => $code], [
                'department_id' => $departments[$dept],
                'name' => $name,
                'description' => "{$name} offered by the ".Department::where('code', $dept)->value('name').' unit.',
                'category' => $category,
                'is_available' => true,
                'requires_appointment' => $appointment,
                'fee' => $fee,
                'processing_days' => $days,
                'operating_days' => $operatingDays ?? self::WEEKDAYS,
                'slots_per_day' => $slots,
            ]);

            $service->requirements()->delete();
            foreach ($requirements as $index => $requirement) {
                $service->requirements()->create(['name' => $requirement, 'is_mandatory' => true, 'sort_order' => $index + 1]);
            }
        }
    }
}
