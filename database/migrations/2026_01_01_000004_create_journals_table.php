<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('journals', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->date('entry_date');
            $table->text('activities_done');
            $table->unsignedInteger('time_spent_minutes')->default(0);
            $table->text('learned')->nullable();
            $table->text('difficulties')->nullable();
            $table->string('projects_worked')->nullable();
            $table->string('skills_developed')->nullable();
            $table->text('results')->nullable();
            $table->text('improvements')->nullable();
            $table->text('ai_summary')->nullable();
            $table->timestamps();

            $table->unique(['user_id', 'entry_date']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('journals');
    }
};
