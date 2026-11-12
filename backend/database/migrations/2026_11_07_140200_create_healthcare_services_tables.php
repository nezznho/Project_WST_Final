<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

/**
 * Services offered by each department and their requirements.
 * Everything here is configurable because the real MHO procedures,
 * fees and requirements still need validation with MHO Bongabong.
 */
return new class extends Migration
{
    public function up(): void
    {
        Schema::create('healthcare_services', function (Blueprint $table) {
            $table->id();
            $table->foreignId('department_id')->constrained()->restrictOnDelete();
            $table->string('code', 30)->unique();
            $table->string('name');
            $table->text('description')->nullable();
            $table->enum('category', ['consultation', 'laboratory', 'program', 'document'])->index();
            $table->boolean('is_available')->default(true)->index();
            $table->boolean('requires_appointment')->default(false);
            $table->decimal('fee', 10, 2)->nullable();
            $table->unsignedSmallInteger('processing_days')->nullable(); // used for "overdue" on documents
            $table->json('operating_days')->nullable();                 // ["mon","tue",...]
            $table->unsignedSmallInteger('slots_per_day')->nullable();
            $table->timestamps();
        });

        Schema::create('service_requirements', function (Blueprint $table) {
            $table->id();
            $table->foreignId('healthcare_service_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->text('description')->nullable();
            $table->boolean('is_mandatory')->default(true);
            $table->unsignedSmallInteger('sort_order')->default(0);
            $table->timestamps();

            $table->index(['healthcare_service_id', 'sort_order']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('service_requirements');
        Schema::dropIfExists('healthcare_services');
    }
};
