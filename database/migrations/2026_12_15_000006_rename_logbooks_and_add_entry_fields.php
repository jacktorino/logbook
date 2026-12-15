<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('logbooks') && ! Schema::hasTable('logbook_entries')) {
            Schema::rename('logbooks', 'logbook_entries');
        }

        $columns = [
            'reference_no' => fn (Blueprint $table) => $table->string('reference_no')->nullable()->unique()->after('id'),
            'batch_id' => fn (Blueprint $table) => $table->string('batch_id')->nullable()->index()->after('reference_no'),
            'program' => fn (Blueprint $table) => $table->string('program')->nullable()->after('full_name'),
            'department' => fn (Blueprint $table) => $table->string('department')->nullable()->after('program'),
            'submitted_by_contact' => fn (Blueprint $table) => $table->string('submitted_by_contact')->nullable()->after('location'),
            'subject_title' => fn (Blueprint $table) => $table->string('subject_title')->nullable()->after('subject_code'),
            'instructor' => fn (Blueprint $table) => $table->string('instructor')->nullable()->after('subject_title'),
            'grade_from' => fn (Blueprint $table) => $table->string('grade_from', 25)->nullable()->after('grade_info'),
            'grade_to' => fn (Blueprint $table) => $table->string('grade_to', 25)->nullable()->after('grade_from'),
            'received_by_id' => fn (Blueprint $table) => $table->foreignId('received_by_id')->nullable()->after('received_by')->constrained('users')->nullOnDelete(),
            'encoded_by_id' => fn (Blueprint $table) => $table->foreignId('encoded_by_id')->nullable()->after('encoded_by')->constrained('users')->nullOnDelete(),
            'returned_by_id' => fn (Blueprint $table) => $table->foreignId('returned_by_id')->nullable()->after('returned_by')->constrained('users')->nullOnDelete(),
            'return_reason' => fn (Blueprint $table) => $table->string('return_reason')->nullable()->after('returned_at'),
            'returned_to' => fn (Blueprint $table) => $table->string('returned_to')->nullable()->after('return_reason'),
        ];

        foreach ($columns as $name => $definition) {
            if (! Schema::hasColumn('logbook_entries', $name)) {
                Schema::table('logbook_entries', $definition);
            }
        }

        if (! Schema::hasColumn('logbook_entries', 'deleted_at')) {
            Schema::table('logbook_entries', function (Blueprint $table) {
                $table->softDeletes();
            });
        }

        // Normalize the legacy "Received" status to the spec's "Accepted".
        DB::table('logbook_entries')->where('status', 'Received')->update(['status' => 'Accepted']);

        $userIdsByUsername = DB::table('users')->pluck('id', 'username');

        $counters = [];
        DB::table('logbook_entries')->orderBy('id')->chunkById(200, function ($rows) use (&$counters, $userIdsByUsername) {
            foreach ($rows as $row) {
                $date = $row->submitted_at ?? $row->log_date ?? $row->created_at ?? now()->toDateString();
                $year = substr((string) $date, 0, 4) ?: (string) now()->year;
                $counters[$year] = ($counters[$year] ?? 0) + 1;

                $update = [
                    'reference_no' => 'LB-'.$year.'-'.str_pad((string) $counters[$year], 6, '0', STR_PAD_LEFT),
                    'batch_id' => $row->batch_upload_id ?: ('BATCH-'.str_pad((string) $row->id, 6, '0', STR_PAD_LEFT)),
                    'received_by_id' => $row->received_by ? ($userIdsByUsername[$row->received_by] ?? null) : null,
                    'encoded_by_id' => $row->encoded_by ? ($userIdsByUsername[$row->encoded_by] ?? null) : null,
                    'returned_by_id' => $row->returned_by ? ($userIdsByUsername[$row->returned_by] ?? null) : null,
                ];

                if ($row->doc_type === 'Correction' && str_contains((string) $row->grade_info, ' to ')) {
                    [$from, $to] = array_pad(explode(' to ', (string) $row->grade_info, 2), 2, '');
                    $update['grade_from'] = trim($from);
                    $update['grade_to'] = trim($to);
                }

                DB::table('logbook_entries')->where('id', $row->id)->update($update);
            }
        });
    }

    public function down(): void
    {
        Schema::table('logbook_entries', function (Blueprint $table) {
            $table->dropForeign(['received_by_id']);
            $table->dropForeign(['encoded_by_id']);
            $table->dropForeign(['returned_by_id']);
            $table->dropColumn([
                'reference_no', 'batch_id', 'program', 'department', 'submitted_by_contact',
                'subject_title', 'instructor', 'grade_from', 'grade_to',
                'received_by_id', 'encoded_by_id', 'returned_by_id',
                'return_reason', 'returned_to', 'deleted_at',
            ]);
        });

        if (Schema::hasTable('logbook_entries')) {
            Schema::rename('logbook_entries', 'logbooks');
        }
    }
};
