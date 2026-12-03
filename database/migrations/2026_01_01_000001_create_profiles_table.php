<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('profiles', function (Blueprint $table) {
            $table->id();
            $table->foreignId('user_id')->unique()->constrained()->cascadeOnDelete();
            $table->string('currency', 10)->default('FCFA');
            $table->boolean('dark_mode')->default(false);
            $table->string('profession_goal')->nullable();
            $table->string('study_level')->nullable();
            $table->string('location')->nullable();
            $table->unsignedTinyInteger('daily_availability_hours')->default(4);
            $table->text('bio')->nullable();
            $table->timestamps();
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('profiles');
    }
};
