<?php

namespace Database\Seeders;

use App\Models\Announcement;
use App\Models\NotificationLog;
use App\Models\NotificationTemplate;
use App\Models\Patient;
use App\Models\User;
use App\Support\Mask;
use Illuminate\Database\Seeder;

/** Notification templates, sample announcements and a sent-notification history. */
class CommunicationSeeder extends Seeder
{
    public function run(): void
    {
        $templates = [
            ['appointment_confirmed', 'in_app', 'Appointment confirmed', 'Hi {patient_name}, your {service_name} appointment on {appointment_date} at {appointment_time} is confirmed. Ref: {reference_no}.'],
            ['appointment_confirmed', 'sms', null, 'MHO Bongabong: {patient_name}, appt for {service_name} on {appointment_date} {appointment_time} confirmed. Ref {reference_no}.'],
            ['appointment_confirmed', 'email', 'Your appointment is confirmed', "Good day {patient_name},\n\nYour appointment for {service_name} on {appointment_date} at {appointment_time} is confirmed.\nReference no.: {reference_no}\n\n{mho_name}\n{mho_contact}"],
            ['appointment_reminder', 'sms', null, 'MHO Bongabong reminder: {patient_name}, you have a {service_name} appointment tomorrow, {appointment_date} {appointment_time}.'],
            ['appointment_cancelled', 'in_app', 'Appointment cancelled', 'Your appointment {reference_no} on {appointment_date} was cancelled. Please book a new schedule.'],
            ['document_status_changed', 'in_app', 'Document application update', 'Your {document_type} application {reference_no} is now {status}.'],
            ['document_ready_for_release', 'sms', null, 'MHO Bongabong: your {document_type} ({reference_no}) is ready for release. Bring a valid ID.'],
            ['registration_verified', 'email', 'Your HealthUP registration is verified', "Good day {patient_name},\n\nYour registration is verified. Your Patient ID is {patient_code}.\n\n{mho_name}"],
            ['lab_result_released', 'in_app', 'Laboratory result available', 'Your laboratory request {reference_no} has been released. Please visit the MHO or log in to view it.'],
            ['staff_account_created', 'email', 'Your HealthUP staff account', "Good day,\n\nA HealthUP account was created for you. Sign in with the temporary password provided and change it on first login.\n\n{mho_name}"],
        ];

        foreach ($templates as [$key, $channel, $subject, $body]) {
            NotificationTemplate::updateOrCreate(['key' => $key, 'channel' => $channel], ['subject' => $subject, 'body' => $body, 'is_active' => true]);
        }

        $adminId = User::where('email', config('healthup.super_admin.email'))->value('id');
        $announcements = [
            ['Free Anti-Rabies Vaccination Drive', 'The MHO will conduct a free anti-rabies vaccination for pets at the Municipal Gymnasium this Saturday, 8:00 AM to 3:00 PM.', 'citizens', 'high', -3, 10, true],
            ['Measles-Rubella Supplemental Immunization', 'All children 9 to 59 months old are encouraged to visit their barangay health station for the MR-OPV supplemental immunization.', 'all', 'high', -10, 20, true],
            ['Updated Health Certificate Requirements', 'Applicants for health certificates must now submit a stool examination result taken within the last 3 months.', 'citizens', 'normal', -20, null, true],
            ['Staff Meeting: Monthly Program Review', 'All program coordinators: monthly review on Friday, 2:00 PM, MHO conference room.', 'staff', 'normal', 2, 7, true],
            ['Holiday Schedule (Draft)', 'Draft announcement on clinic schedule during the holidays.', 'all', 'low', null, null, false],
            ['Dengue Awareness Month', 'Practice 4S: Search and destroy, Self-protection, Seek early consultation, Support fogging.', 'all', 'normal', -60, -30, true],
        ];

        foreach ($announcements as [$title, $body, $audience, $priority, $publishOffset, $expiresOffset, $published]) {
            Announcement::create([
                'title' => $title, 'body' => $body, 'audience' => $audience, 'priority' => $priority,
                'publish_at' => $publishOffset !== null ? now()->addDays($publishOffset) : null,
                'expires_at' => $expiresOffset !== null ? now()->addDays($expiresOffset) : null,
                'is_published' => $published, 'created_by' => $adminId,
            ]);
        }

        // Sent notification history (masked recipients)
        $patients = Patient::whereNotNull('contact_number')->inRandomOrder()->limit(120)->get();
        foreach ($patients as $index => $patient) {
            $channel = fake()->randomElement(['sms', 'sms', 'in_app', 'email']);
            $sentAt = now()->subMinutes(fake()->numberBetween(10, 60 * 24 * 60));
            $status = fake()->boolean(93) ? 'sent' : 'failed';
            NotificationLog::create([
                'template_key' => fake()->randomElement(['appointment_confirmed', 'appointment_reminder', 'document_status_changed', 'document_ready_for_release', 'lab_result_released']),
                'channel' => $channel,
                'recipient' => match ($channel) {
                    'sms' => Mask::phone($patient->contact_number),
                    'email' => Mask::email($patient->email ?? 'patient'.$index.'@gmail.com'),
                    default => Mask::name($patient->first_name, $patient->last_name),
                },
                'user_id' => $patient->user_id,
                'subject' => $channel === 'sms' ? null : 'HealthUP notification',
                'status' => $status,
                'error' => $status === 'failed' ? 'SMS gateway timeout' : null,
                'sent_at' => $sentAt,
                'created_at' => $sentAt,
                'updated_at' => $sentAt,
            ]);
        }
    }
}
