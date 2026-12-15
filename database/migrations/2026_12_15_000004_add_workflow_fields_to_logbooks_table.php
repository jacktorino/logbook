<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::table('logbooks', function (Blueprint $table) {
            $table->string('location', 255)->nullable()->after('sender_name');
            $table->string('received_by')->nullable()->after('uploaded_by');
            $table->string('encoded_by')->nullable()->after('received_by');
            $table->timestamp('encoded_at')->nullable()->after('encoded_by');
            $table->string('returned_by')->nullable()->after('flagged_for_return');
            $table->timestamp('returned_at')->nullable()->after('returned_by');
        });
    }

    public function down(): void
    {
        Schema::table('logbooks', function (Blueprint $table) {
            $table->dropColumn(['location', 'received_by', 'encoded_by', 'encoded_at', 'returned_by', 'returned_at']);
        });
    }
};
