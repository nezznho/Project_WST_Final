<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Document applications handled by the MHO.
 * For death / exhumation / cadaver transfer we only model the MHO's part
 * (tracking and referral); civil registry certification belongs to the
 * Municipal Civil Registrar.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('document_applications', function (Blueprint $table) {
            $table->id();
            $table->string('reference_no', 30)->unique();
            $table->foreignId('applicant_patient_id')->nullable()->constrained('patients')->nullOnDelete();
            $table->foreignId('healthcare_service_id')->nullable()->constrained()->nullOnDelete(); // gives processing_days
            $table->string('applicant_name');
            $table->enum('document_type', [
                'medical_certificate', 'sanitary_permit', 'health_certificate', 'medico_legal',
                'death_certificate_related', 'exhumation', 'cadaver_transfer', 'other',
            ])->index();
            $table->enum('status', ['pending', 'processing', 'for_approval', 'approved', 'rejected', 'released'])->default('pending')->index();
            $table->timestamp('submitted_at')->index();
            $table->foreignId('processed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->foreignId('approved_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('released_at')->nullable();
            $table->text('remarks')->nullable();
            $table->timestamps();
            $table->softDeletes();
        });

        // Status timeline ("submitted -> processing -> for approval -> ...")
        Schema::create('document_application_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_application_id')->constrained()->cascadeOnDelete();
            $table->string('status', 30);
            $table->string('remarks')->nullable();
            $table->foreignId('changed_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamp('created_at')->useCurrent();
        });

        Schema::create('document_application_files', function (Blueprint $table) {
            $table->id();
            $table->foreignId('document_application_id')->constrained()->cascadeOnDelete();
            $table->foreignId('requirement_id')->nullable()->constrained('service_requirements')->nullOnDelete();
            $table->string('file_path');
            $table->string('original_name');
            $table->timestamp('uploaded_at')->useCurrent();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('document_application_files');
        Schema::dropIfExists('document_application_logs');
        Schema::dropIfExists('document_applications');
    }
};
