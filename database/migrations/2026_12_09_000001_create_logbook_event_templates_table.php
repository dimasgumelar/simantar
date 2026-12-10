<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('logbook_event_templates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('transmission_id')->constrained()->cascadeOnDelete();
            $table->string('name');
            $table->time('start_time');
            $table->time('end_time');
            $table->timestamps();

            $table->unique(['transmission_id', 'name']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('logbook_event_templates');
    }
};
