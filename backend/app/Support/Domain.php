<?php

namespace App\Support;

/**
 * Fixed lists used across the API (labels for programs, document types,
 * statuses). Keeping them in one class makes them easy to find and explain.
 */
class Domain
{
    public const PROGRAMS = [
        'rabies' => 'Rabies Control',
        'tb' => 'TB-DOTS',
        'immunization' => 'Immunization',
        'maternal' => 'Maternal Health',
        'family_planning' => 'Family Planning',
        'child_health' => 'Child Health',
        'nutrition' => 'Nutrition',
        'dental' => 'Dental',
        'rti_sti_hiv' => 'RTI/STI/HIV-AIDS',
    ];

    /** Programs whose records are confidential: admin views get aggregate counts only. */
    public const CONFIDENTIAL_PROGRAMS = ['tb', 'rti_sti_hiv'];

    /** Department code that runs each program. */
    public const PROGRAM_DEPARTMENTS = [
        'rabies' => 'RAB', 'tb' => 'TBD', 'immunization' => 'IMM', 'maternal' => 'MAT',
        'family_planning' => 'FPL', 'child_health' => 'CHH', 'nutrition' => 'NUT',
        'dental' => 'DEN', 'rti_sti_hiv' => 'RSH',
    ];

    /** Departments whose consultations are always confidential. */
    public const CONFIDENTIAL_DEPARTMENTS = ['TBD', 'RSH', 'MLG'];

    public const DOCUMENT_TYPES = [
        'medical_certificate' => 'Medical Certificate',
        'sanitary_permit' => 'Sanitary Permit',
        'health_certificate' => 'Health Certificate',
        'medico_legal' => 'Medico-Legal Certificate',
        'death_certificate_related' => 'Death Certificate (MHO part)',
        'exhumation' => 'Exhumation Permit (MHO part)',
        'cadaver_transfer' => 'Cadaver Transfer (MHO part)',
        'other' => 'Other',
    ];

    public const DOCUMENT_STATUSES = ['pending', 'processing', 'for_approval', 'approved', 'rejected', 'released'];

    public const LAB_STAGES = ['requested', 'sample_collected', 'processing', 'result_encoded', 'validated', 'released'];

    /** Lab status => timestamp column recording when the request reached it. */
    public const LAB_STAGE_COLUMNS = [
        'requested' => 'created_at',
        'sample_collected' => 'sample_collected_at',
        'processing' => 'processing_at',
        'result_encoded' => 'result_encoded_at',
        'validated' => 'validated_at',
        'released' => 'released_at',
    ];

    public const APPOINTMENT_STATUSES = ['pending', 'approved', 'rescheduled', 'completed', 'cancelled', 'no_show'];

    public static function programLabel(string $program): string
    {
        return self::PROGRAMS[$program] ?? $program;
    }

    public static function documentLabel(string $type): string
    {
        return self::DOCUMENT_TYPES[$type] ?? $type;
    }
}
