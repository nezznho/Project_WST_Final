<?php

namespace Database\Seeders;

use App\Models\Appointment;
use App\Models\Consultation;
use App\Models\Department;
use App\Models\DocumentApplication;
use App\Models\DocumentApplicationLog;
use App\Models\Feedback;
use App\Models\HealthcareService;
use App\Models\LaboratoryRequest;
use App\Models\Patient;
use App\Models\ProgramRecord;
use App\Models\User;
use App\Support\Domain;
use Carbon\CarbonImmutable;
use Database\Factories\LaboratoryRequestFactory;
use Illuminate\Database\Seeder;
use Illuminate\Support\Collection;
use Illuminate\Support\Str;

/**
 * Six months of realistic MHO activity so the dashboard and charts look alive:
 * appointments, consultations, laboratory requests, program records,
 * document applications (with status timelines) and feedback.
 */
class OperationsSeeder extends Seeder
{
    private Collection $patients;
    private Collection $services;
    private Collection $staffByDept;   // department_id => [user ids]
    private Collection $deptCodes;     // department_id => code
    private int $seq = 0;

    public function run(): void
    {
        $this->patients = Patient::where('registration_status', 'verified')->get(['id', 'created_at', 'first_name', 'middle_name', 'last_name']);
        $this->services = HealthcareService::with('requirements')->get()->keyBy('code');
        $this->staffByDept = User::where('user_type', User::TYPE_STAFF)->get(['id', 'department_id'])->groupBy('department_id')->map->pluck('id');
        $this->deptCodes = Department::pluck('code', 'id');

        $this->seedAppointmentsAndConsultations();
        $this->seedWalkInConsultations();
        $this->seedLaboratoryRequests();
        $this->seedProgramRecords();
        $this->seedDocumentApplications();
        $this->seedFeedback();
    }

    // ------------------------------------------------------------------ appointments

    private function seedAppointmentsAndConsultations(): void
    {
        $bookable = $this->services->filter(fn ($s) => $s->requires_appointment && $s->category !== 'document')->values();
        $today = CarbonImmutable::today();

        for ($day = $today->subDays(180); $day->lte($today->addDays(14)); $day = $day->addDay()) {
            if ($day->isSunday()) {
                continue; // closed on Sundays; Saturdays have a lighter half-day schedule
            }
            // Slight growth over time + weekday variation
            $progress = 1 - $today->diffInDays($day, true) / 180;
            $count = (int) round(fake()->numberBetween(4, 9) * (0.7 + 0.6 * max($progress, 0)) * ($day->isSaturday() ? 0.4 : 1));

            for ($i = 0; $i < $count; $i++) {
                $service = $bookable->random();
                $patient = $this->patients->random();
                $status = $this->appointmentStatus($day, $today);
                $staff = $this->staffFor($service->department_id);

                $appointment = Appointment::create([
                    'reference_no' => $this->ref('APT', $day),
                    'patient_id' => $patient->id,
                    'healthcare_service_id' => $service->id,
                    'assigned_staff_id' => in_array($status, ['approved', 'completed', 'no_show', 'rescheduled'], true) ? $staff : null,
                    'scheduled_date' => $day->toDateString(),
                    'scheduled_time' => fake()->randomElement(['08:00', '08:30', '09:00', '09:30', '10:00', '10:30', '13:00', '13:30', '14:00', '15:00']),
                    'status' => $status,
                    'source' => fake()->boolean(65) ? 'online' : 'walk_in',
                    'cancellation_reason' => $status === 'cancelled' ? fake()->randomElement(['Patient request', 'Schedule conflict', 'Patient is feeling better']) : null,
                    'cancelled_at' => $status === 'cancelled' ? $day->subDay()->setTime(15, 0) : null,
                    'created_at' => $day->subDays(fake()->numberBetween(1, 7))->setTime(fake()->numberBetween(7, 20), fake()->numberBetween(0, 59)),
                    'updated_at' => $day,
                ]);

                if ($status === 'completed' && in_array($service->category, ['consultation', 'program'], true)) {
                    $this->createConsultation($patient->id, $service->department_id, $day->setTime(fake()->numberBetween(8, 15), fake()->numberBetween(0, 59)), $appointment->id, $staff);
                }
            }
        }
    }

    private function appointmentStatus(CarbonImmutable $day, CarbonImmutable $today): string
    {
        if ($day->gt($today)) {
            return fake()->randomElement(['pending', 'pending', 'approved', 'approved', 'approved', 'rescheduled', 'cancelled']);
        }
        if ($day->eq($today)) {
            return fake()->randomElement(['approved', 'approved', 'pending', 'completed', 'completed']);
        }

        return fake()->randomElement(array_merge(array_fill(0, 14, 'completed'), ['no_show', 'no_show', 'cancelled', 'cancelled', 'rescheduled']));
    }

    // ------------------------------------------------------------------ consultations

    private function seedWalkInConsultations(): void
    {
        $departments = Department::whereIn('code', ['OPD', 'OPD', 'RAB', 'TBD', 'RSH', 'MAT', 'CHH', 'DEN', 'MLG'])->pluck('id')->all();

        for ($i = 0; $i < 260; $i++) {
            $date = CarbonImmutable::now()->subDays((int) floor(180 * (1 - sqrt(fake()->randomFloat(4, 0, 1)))))
                ->setTime(fake()->numberBetween(8, 16), fake()->numberBetween(0, 59));
            if ($date->isFuture()) {
                $date = CarbonImmutable::now()->subHour();
            }
            $deptId = fake()->randomElement($departments);
            $this->createConsultation($this->patients->random()->id, $deptId, $date, null, $this->staffFor($deptId));
        }
    }

    private function createConsultation(int $patientId, int $deptId, CarbonImmutable $date, ?int $appointmentId, ?int $staffId): void
    {
        $confidential = in_array($this->deptCodes[$deptId], Domain::CONFIDENTIAL_DEPARTMENTS, true);

        Consultation::create([
            'patient_id' => $patientId,
            'appointment_id' => $appointmentId,
            'department_id' => $deptId,
            'attended_by' => $staffId,
            'consultation_date' => $date,
            'chief_complaint' => fake()->randomElement(['Fever', 'Cough and colds', 'Headache', 'Body malaise', 'Follow-up check-up', 'Hypertension monitoring', 'Toothache', 'Animal bite', 'Prenatal visit']),
            'diagnosis' => fake()->randomElement(['Acute upper respiratory infection', 'Essential hypertension', 'Acute gastroenteritis', 'Dental caries', 'Category II animal bite', 'Normal pregnancy']),
            'is_confidential' => $confidential,
            'status' => $date->isToday() ? fake()->randomElement(['ongoing', 'completed']) : fake()->randomElement(['completed', 'completed', 'completed', 'completed', 'referred']),
            'created_at' => $date,
            'updated_at' => $date,
        ]);
    }

    // ------------------------------------------------------------------ laboratory

    private function seedLaboratoryRequests(): void
    {
        $labStaff = $this->staffByDept[Department::where('code', 'LAB')->value('id')] ?? collect();
        $requesters = $this->staffByDept->flatten();

        for ($i = 0; $i < 340; $i++) {
            $created = CarbonImmutable::now()->subMinutes((int) floor(180 * 24 * 60 * (1 - sqrt(fake()->randomFloat(4, 0, 1)))));
            $ageHours = $created->diffInHours(now(), true);

            // Older requests are finished; recent ones are spread along the pipeline
            $stageIndex = match (true) {
                $ageHours > 120 => fake()->boolean(96) ? 5 : fake()->numberBetween(1, 3), // a few stuck = overdue
                $ageHours > 48 => fake()->numberBetween(3, 5),
                $ageHours > 12 => fake()->numberBetween(1, 4),
                default => fake()->numberBetween(0, 2),
            };

            $attributes = [
                'reference_no' => $this->ref('LAB', $created),
                'patient_id' => $this->patients->random()->id,
                'requested_by' => $requesters->random(),
                'test_type' => fake()->randomElement(LaboratoryRequestFactory::TESTS),
                'status' => Domain::LAB_STAGES[$stageIndex],
                'result' => $stageIndex >= 3 ? fake()->randomElement(['Within normal limits', 'Slightly elevated', 'Negative', 'Positive']) : null,
                'created_at' => $created,
                'updated_at' => $created,
            ];

            // Fill one timestamp per completed stage
            $cursor = $created;
            foreach (array_slice(Domain::LAB_STAGES, 1, $stageIndex) as $stage) {
                $cursor = $cursor->addMinutes(fake()->numberBetween(30, 900));
                if ($cursor->isFuture()) {
                    $cursor = CarbonImmutable::now()->subMinutes(5);
                }
                $attributes[Domain::LAB_STAGE_COLUMNS[$stage]] = $cursor;
                $attributes['updated_at'] = $cursor;
            }

            LaboratoryRequest::create($attributes);
        }
        unset($labStaff);
    }

    // ------------------------------------------------------------------ programs

    private function seedProgramRecords(): void
    {
        $counts = ['rabies' => 45, 'tb' => 22, 'immunization' => 70, 'maternal' => 40, 'family_planning' => 35, 'child_health' => 40, 'nutrition' => 30, 'dental' => 30, 'rti_sti_hiv' => 12];
        $deptIds = Department::pluck('id', 'code');

        foreach ($counts as $program => $count) {
            for ($i = 0; $i < $count; $i++) {
                $enrolled = CarbonImmutable::today()->subDays(fake()->numberBetween(0, 180));
                $status = $enrolled->lt(now()->subDays(120)) && fake()->boolean(45)
                    ? fake()->randomElement(['completed', 'completed', 'defaulted', 'transferred'])
                    : 'active';

                $followUp = $status === 'active'
                    ? CarbonImmutable::today()->addDays(fake()->numberBetween(-14, 30)) // negative = missed
                    : null;

                ProgramRecord::create([
                    'patient_id' => $this->patients->random()->id,
                    'program' => $program,
                    'department_id' => $deptIds[Domain::PROGRAM_DEPARTMENTS[$program]],
                    'status' => $status,
                    'enrolled_at' => $enrolled->toDateString(),
                    'next_follow_up' => $followUp?->toDateString(),
                    'is_confidential' => in_array($program, Domain::CONFIDENTIAL_PROGRAMS, true),
                    'details' => ['notes' => 'Seeded program details', 'visits' => fake()->numberBetween(1, 8)],
                    'created_at' => $enrolled,
                    'updated_at' => $enrolled,
                ]);
            }
        }
    }

    // ------------------------------------------------------------------ documents

    private function seedDocumentApplications(): void
    {
        $typeToService = [
            'medical_certificate' => 'REC-MC', 'sanitary_permit' => 'SAN-PRM', 'health_certificate' => 'SAN-HC',
            'medico_legal' => 'MLG-CERT', 'death_certificate_related' => 'REC-DTH', 'exhumation' => 'REC-EXH',
            'cadaver_transfer' => 'REC-CAD', 'other' => null,
        ];
        $weights = ['medical_certificate' => 40, 'health_certificate' => 30, 'sanitary_permit' => 14, 'medico_legal' => 6, 'death_certificate_related' => 5, 'exhumation' => 2, 'cadaver_transfer' => 2, 'other' => 3];
        $pool = collect($weights)->flatMap(fn ($w, $type) => array_fill(0, $w, $type))->all();
        $processors = $this->staffByDept->flatten();
        $approver = User::where('email', config('healthup.super_admin.email'))->value('id');

        for ($i = 0; $i < 190; $i++) {
            $type = fake()->randomElement($pool);
            $service = $typeToService[$type] ? $this->services[$typeToService[$type]] : null;
            $submitted = CarbonImmutable::now()->subMinutes((int) floor(180 * 24 * 60 * (1 - sqrt(fake()->randomFloat(4, 0, 1)))));
            $patient = fake()->boolean(80) ? $this->patients->random() : null;
            $days = $service?->processing_days ?? 3;
            $age = $submitted->diffInDays(now(), true);

            // Walk the status path; recent applications stop earlier (some get stuck -> overdue)
            $path = fake()->boolean(7) ? ['pending', 'processing', 'rejected'] : ['pending', 'processing', 'for_approval', 'approved', 'released'];
            $reach = $age > $days + 3 ? count($path) - (fake()->boolean(8) ? fake()->numberBetween(2, 3) : 1) : fake()->numberBetween(0, count($path) - 1);
            $reach = max(0, min($reach, count($path) - 1));

            $application = DocumentApplication::create([
                'reference_no' => $this->ref('DOC', $submitted),
                'applicant_patient_id' => $patient?->id,
                'healthcare_service_id' => $service?->id,
                'applicant_name' => $patient
                    ? trim("{$patient->first_name} {$patient->last_name}")
                    : fake()->randomElement(['Juan Dela Cruz', 'Bongabong Bakery', 'Sari-Sari Store ni Aling Nena', 'Mindoro Water Station', 'Ramon Fajardo']),
                'document_type' => $type,
                'status' => $path[$reach],
                'submitted_at' => $submitted,
                'processed_by' => $reach >= 1 ? $processors->random() : null,
                'approved_by' => in_array($path[$reach], ['approved', 'released'], true) ? $approver : null,
                'remarks' => $path[$reach] === 'rejected' ? 'Incomplete requirements' : null,
                'created_at' => $submitted,
                'updated_at' => $submitted,
            ]);

            $cursor = $submitted;
            for ($step = 0; $step <= $reach; $step++) {
                if ($step > 0) {
                    $cursor = $cursor->addHours(fake()->numberBetween(2, max(3, (int) ($days * 24 / 3))));
                    if ($cursor->isFuture()) {
                        $cursor = CarbonImmutable::now()->subMinutes(10);
                    }
                }
                DocumentApplicationLog::create([
                    'document_application_id' => $application->id,
                    'status' => $path[$step],
                    'remarks' => $step === 0 ? 'Application submitted' : null,
                    'changed_by' => $step === 0 ? null : $processors->random(),
                    'created_at' => $cursor,
                ]);
            }

            if ($path[$reach] === 'released') {
                $application->forceFill(['released_at' => $cursor, 'updated_at' => $cursor])->saveQuietly();
            }

            // Requirement file metadata (no real files in the demo)
            foreach ($service?->requirements ?? [] as $requirement) {
                $application->files()->create([
                    'requirement_id' => $requirement->id,
                    'file_path' => 'document-requirements/'.$application->reference_no.'/'.Str::slug($requirement->name).'.pdf',
                    'original_name' => Str::slug($requirement->name).'.pdf',
                    'uploaded_at' => $submitted,
                ]);
            }
        }
    }

    // ------------------------------------------------------------------ feedback

    private function seedFeedback(): void
    {
        $services = $this->services->values();
        $complaints = ['Long waiting time', 'Unclear instructions for requirements', 'Online booking slot unavailable', 'Staff was not around during office hours', 'Laboratory result took long'];
        $suggestions = ['Add more online slots', 'Send SMS reminders before appointments', 'Provide a queue number display', 'Extend Saturday clinic hours'];
        $praise = ['Very accommodating staff', 'Fast and organized service', 'Clean facility', 'Helpful nurse', 'Thank you MHO Bongabong!'];
        $handlers = User::whereIn('user_type', [User::TYPE_STAFF, User::TYPE_SUPER_ADMIN])->pluck('id');

        for ($i = 0; $i < 160; $i++) {
            $type = fake()->randomElement(['rating', 'rating', 'rating', 'rating', 'complaint', 'suggestion']);
            $created = CarbonImmutable::now()->subMinutes((int) floor(180 * 24 * 60 * (1 - sqrt(fake()->randomFloat(4, 0, 1)))));
            $old = $created->lt(now()->subDays(14));
            $status = $old ? fake()->randomElement(['resolved', 'resolved', 'resolved', 'dismissed', 'in_review']) : fake()->randomElement(['new', 'new', 'in_review', 'resolved']);
            $rating = match ($type) {
                'rating' => fake()->randomElement([5, 5, 5, 4, 4, 4, 3, 2]),
                'complaint' => fake()->randomElement([1, 2, 2, 3, null]),
                default => null,
            };
            [$subject, $message] = match ($type) {
                'complaint' => [$c = fake()->randomElement($complaints), $c.'. '.fake()->sentence(10)],
                'suggestion' => [$s = fake()->randomElement($suggestions), $s.'. '.fake()->sentence(8)],
                default => [$p = fake()->randomElement($praise), $p],
            };
            $patient = $this->patients->random();

            Feedback::create([
                'patient_id' => $patient->id,
                'type' => $type,
                'healthcare_service_id' => $services->random()->id,
                'rating' => $rating,
                'subject' => $subject,
                'message' => $message,
                'status' => $status,
                'response' => in_array($status, ['resolved', 'dismissed'], true) ? 'Thank you for your feedback. We have forwarded this to the concerned unit.' : null,
                'handled_by' => $status === 'new' ? null : $handlers->random(),
                'responded_at' => in_array($status, ['resolved', 'dismissed'], true) ? $created->addDays(fake()->numberBetween(1, 5)) : null,
                'created_at' => $created,
                'updated_at' => $created,
            ]);
        }
    }

    // ------------------------------------------------------------------ helpers

    private function staffFor(int $departmentId): ?int
    {
        $ids = $this->staffByDept[$departmentId] ?? collect();

        return $ids->isEmpty() ? null : $ids->random();
    }

    /** APT-2611-000123 */
    private function ref(string $prefix, CarbonImmutable $date): string
    {
        return sprintf('%s-%s-%06d', $prefix, $date->format('ym'), ++$this->seq);
    }
}
