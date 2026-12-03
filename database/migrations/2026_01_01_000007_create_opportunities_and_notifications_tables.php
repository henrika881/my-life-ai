<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('opportunities', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('title');
            $table->string('organization')->nullable();
            $table->enum('category', ['internship', 'training', 'scholarship', 'contest', 'freelance', 'job'])->default('internship');
            $table->text('description')->nullable();
            $table->text('eligibility')->nullable();
            $table->date('deadline')->nullable();
            $table->string('source_url')->nullable();
            $table->enum('status', ['to_review', 'interesting', 'applied', 'closed'])->default('to_review');
            $table->unsignedTinyInteger('ai_match_score')->nullable();
            $table->text('ai_analysis')->nullable();
            $table->timestamps();
        });

        Schema::create('app_notifications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->constrained()->cascadeOnDelete();
            $table->string('type', 50)->default('info'); // task, goal, budget, opportunity, ai_summary
            $table->string('title');
            $table->text('body');
            $table->string('action_url')->nullable();
            $table->timestamp('read_at')->nullable();
            $table->timestamps();

            $table->index(['user_id', 'read_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('app_notifications');
        Schema::dropIfExists('opportunities');
    }
};
