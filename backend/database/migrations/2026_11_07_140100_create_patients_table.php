<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Centralized patient identity: one row per person, one Patient ID
 * (HUP-YYYY-000001). Every service record links to patients.id.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('patients', function (Blueprint $table) {
            $table->id();
            $table->string('patient_code', 20)->unique();
            $table->foreignId('user_id')->nullable()->unique()->constrained()->nullOnDelete(); // linked citizen account
            $table->string('first_name', 100);
            $table->string('middle_name', 100)->nullable();
            $table->string('last_name', 100);
            $table->string('suffix', 20)->nullable();
            $table->enum('sex', ['male', 'female']);
            $table->date('birthdate');
            $table->enum('civil_status', ['single', 'married', 'widowed', 'separated'])->nullable();
            $table->string('contact_number', 20)->nullable();
            $table->string('email')->nullable();
            $table->string('barangay', 100)->index();
            $table->string('purok_street')->nullable();
            $table->text('philhealth_no')->nullable(); // encrypted cast, so text
            $table->enum('registration_status', ['pending', 'verified', 'rejected'])->default('pending')->index();
            $table->string('verification_remarks')->nullable();
            $table->timestamp('verified_at')->nullable();
            $table->foreignId('registered_by')->nullable()->constrained('users')->nullOnDelete();
            $table->timestamps();
            $table->softDeletes();

            $table->index(['last_name', 'first_name']);
            $table->index('created_at');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('patients');
    }
};
