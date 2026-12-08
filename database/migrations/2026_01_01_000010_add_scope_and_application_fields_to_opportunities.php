<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('opportunities', function (Blueprint $table) {
            $table->enum('scope', ['national', 'international'])->default('national')->after('category');
            $table->string('location_label')->nullable()->after('scope');
            $table->string('contact_email')->nullable()->after('source_url');
            $table->longText('generated_cover_letter')->nullable()->after('ai_analysis');
            $table->timestamp('applied_at')->nullable()->after('generated_cover_letter');
        });
    }

    public function down(): void
    {
        Schema::table('opportunities', function (Blueprint $table) {
            $table->dropColumn(['scope', 'location_label', 'contact_email', 'generated_cover_letter', 'applied_at']);
        });
    }
};
