<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Consultations, laboratory requests and program records.
 * Clinical content (diagnosis, lab result, program details) is encrypted
 * at rest and is NEVER returned by any /admin endpoint.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('consultations', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->restrictOnDelete();
            $table->foreignId('appointment_id')->nullable()->constrained()->nullOnDelete();
            $table->foreignId('department_id')->constrained()->restrictOnDelete();
            $table->foreignId('attended_by')->nullable()->constrained('users')->nullOnDelete();
            $table->dateTime('consultation_date')->index();
            $table->string('chief_complaint')->nullable();
            $table->text('diagnosis')->nullable(); // encrypted
            $table->boolean('is_confidential')->default(false)->index();
            $table->enum('status', ['ongoing', 'completed', 'referred'])->default('completed')->index();
            $table->timestamps();
            $table->softDeletes();
        });

        Schema::create('laboratory_requests', function (Blueprint $table) {
            $table->id();
            $table->string('reference_no', 30)->unique();
            $table->foreignId('patient_id')->constrained()->restrictOnDelete();
            $table->foreignId('requested_by')->nullable()->constrained('users')->nullOnDelete();
            $table->string('test_type', 100)->index();
            $table->enum('status', ['requested', 'sample_collected', 'processing', 'result_encoded', 'validated', 'released'])->default('requested')->index();
            $table->text('result')->nullable(); // encrypted, never sent to admin endpoints
            // One timestamp per pipeline stage, used for turnaround time
            $table->timestamp('sample_collected_at')->nullable();
            $table->timestamp('processing_at')->nullable();
            $table->timestamp('result_encoded_at')->nullable();
            $table->timestamp('validated_at')->nullable();
            $table->timestamp('released_at')->nullable();
            $table->timestamps();
            $table->softDeletes();

            $table->index('created_at');
        });

        Schema::create('program_records', function (Blueprint $table) {
            $table->id();
            $table->foreignId('patient_id')->constrained()->restrictOnDelete();
            $table->enum('program', ['rabies', 'tb', 'immunization', 'maternal', 'family_planning', 'child_health', 'nutrition', 'dental', 'rti_sti_hiv'])->index();
            $table->foreignId('department_id')->constrained()->restrictOnDelete();
            $table->enum('status', ['active', 'completed', 'defaulted', 'transferred'])->default('active')->index();
            $table->date('enrolled_at')->index();
            $table->date('next_follow_up')->nullable()->index();
            $table->boolean('is_confidential')->default(false);
            $table->text('details')->nullable(); // encrypted JSON, program-specific
            $table->timestamps();
            $table->softDeletes();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('program_records');
        Schema::dropIfExists('laboratory_requests');
        Schema::dropIfExists('consultations');
    }
};
