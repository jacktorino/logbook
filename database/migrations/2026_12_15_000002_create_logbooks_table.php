<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('logbooks', function (Blueprint $table) {
            $table->id();
            $table->string('firebase_doc_id', 100)->nullable()->unique();
            $table->string('student_id', 100);
            $table->string('full_name');
            $table->string('email_address')->nullable();
            $table->string('grade_info', 50);
            $table->string('subject_code', 100);
            $table->string('school_year', 50);
            $table->string('date_received', 50);
            $table->string('sender_name');
            $table->date('log_date')->nullable();
            $table->string('log_timestamp', 100)->nullable();
            $table->string('doc_type', 50);
            $table->text('file_link')->nullable();
            $table->string('file_name');
            $table->string('uploaded_by');
            $table->unsignedTinyInteger('flagged_for_return')->default(0);
            $table->text('remarks')->nullable();
            $table->string('updated_by')->nullable();
            $table->string('batch_upload_id', 50)->nullable();
            $table->string('status', 20)->default('Pending');
            $table->timestamps();

            $table->unique(['student_id', 'full_name', 'subject_code', 'school_year', 'doc_type', 'grade_info'], 'unique_log');
            $table->index('flagged_for_return');
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('logbooks');
    }
};
