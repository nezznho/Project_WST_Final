<?php

namespace Tests\Feature\Admin;

use App\Models\Appointment;
use App\Models\AuditLog;
use App\Models\DocumentApplication;
use App\Models\Feedback;
use App\Models\HealthcareService;
use App\Models\Patient;
use App\Models\User;
use Database\Seeders\DatabaseSeeder;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

/**
 * Seeds the full demo dataset once and calls every read endpoint of the
 * Super Admin API, so a broken query or resource is caught immediately.
 */
class EndpointSmokeTest extends TestCase
{
    use RefreshDatabase;

    public function test_every_admin_read_endpoint_responds(): void
    {
        $this->seed(DatabaseSeeder::class);
        $admin = User::where('email', config('healthup.super_admin.email'))->firstOrFail();
        $this->actingAs($admin);

        $ids = [
            'staff' => User::where('user_type', 'staff')->value('id'),
            'patient' => Patient::value('id'),
            'service' => HealthcareService::value('id'),
            'appointment' => Appointment::value('id'),
            'document' => DocumentApplication::value('id'),
            'feedback' => Feedback::value('id'),
            'audit' => AuditLog::value('id'),
        ];

        $endpoints = [
            '/api/v1/admin/dashboard/summary',
            '/api/v1/admin/dashboard/charts',
            '/api/v1/admin/dashboard/recent-activity',
            '/api/v1/admin/staff?search=a&sort=last_login_at&direction=desc',
            "/api/v1/admin/staff/{$ids['staff']}",
            '/api/v1/admin/roles',
            '/api/v1/admin/permissions',
            '/api/v1/admin/departments',
            '/api/v1/admin/patients?registration_status=pending&per_page=5',
            '/api/v1/admin/patients/barangays',
            "/api/v1/admin/patients/{$ids['patient']}",
            '/api/v1/admin/services?per_page=100',
            "/api/v1/admin/services/{$ids['service']}",
            "/api/v1/admin/services/{$ids['service']}/requirements",
            '/api/v1/admin/appointments?status=completed&department_id=1',
            "/api/v1/admin/appointments/{$ids['appointment']}",
            '/api/v1/admin/appointments/calendar?month='.now()->format('Y-m'),
            '/api/v1/admin/consultations',
            '/api/v1/admin/consultations/stats',
            '/api/v1/admin/laboratory-requests?overdue=1',
            '/api/v1/admin/laboratory-requests/stats',
            '/api/v1/admin/programs/summary',
            '/api/v1/admin/programs/immunization/records?follow_up=missed',
            '/api/v1/admin/programs/tb/records',
            '/api/v1/admin/programs/rabies/stats',
            '/api/v1/admin/programs/rti_sti_hiv/stats',
            '/api/v1/admin/document-applications?overdue=1',
            "/api/v1/admin/document-applications/{$ids['document']}",
            '/api/v1/admin/document-applications/stats',
            '/api/v1/admin/reports',
            '/api/v1/admin/announcements',
            '/api/v1/admin/notification-templates',
            '/api/v1/admin/notifications/logs',
            '/api/v1/admin/audit-logs',
            "/api/v1/admin/audit-logs/{$ids['audit']}",
            '/api/v1/admin/audit-logs/filters',
            '/api/v1/admin/login-activities?status=failed',
            '/api/v1/admin/settings',
            '/api/v1/admin/backups',
            '/api/v1/admin/feedback?type=complaint',
            "/api/v1/admin/feedback/{$ids['feedback']}",
            '/api/v1/admin/feedback/stats',
        ];

        foreach (['service-utilization', 'appointments', 'patient-registrations', 'document-applications', 'program-summary', 'laboratory-turnaround', 'feedback-summary'] as $type) {
            $endpoints[] = "/api/v1/admin/reports/{$type}?from=".now()->subMonths(3)->toDateString().'&to='.now()->toDateString();
        }

        foreach ($endpoints as $url) {
            $response = $this->getJson($url);
            $this->assertSame(200, $response->status(), "GET {$url} returned {$response->status()}: ".mb_substr($response->getContent(), 0, 400));
        }
    }
}
