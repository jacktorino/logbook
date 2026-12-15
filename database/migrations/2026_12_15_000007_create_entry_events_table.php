<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        if (Schema::hasTable('entry_events')) {
            return;
        }

        Schema::create('entry_events', function (Blueprint $table) {
            $table->id();
            $table->foreignId('entry_id')->constrained('logbook_entries')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('from_status')->nullable();
            $table->string('to_status');
            $table->text('note')->nullable();
            $table->timestamps();

            $table->index(['entry_id', 'created_at']);
        });

        // Backfill a simple audit trail for entries that already exist.
        $userIdsByUsername = DB::table('users')->pluck('id', 'username');
        $now = now();

        DB::table('logbook_entries')->orderBy('id')->chunkById(200, function ($rows) use ($userIdsByUsername, $now) {
            foreach ($rows as $row) {
                DB::table('entry_events')->insert([
                    'entry_id' => $row->id,
                    'user_id' => null,
                    'from_status' => null,
                    'to_status' => 'Pending',
                    'note' => 'Submitted',
                    'created_at' => $row->submitted_at ?? $row->created_at ?? $now,
                    'updated_at' => $row->submitted_at ?? $row->created_at ?? $now,
                ]);

                if ($row->received_by && $row->status !== 'Pending') {
                    DB::table('entry_events')->insert([
                        'entry_id' => $row->id,
                        'user_id' => $userIdsByUsername[$row->received_by] ?? null,
                        'from_status' => 'Pending',
                        'to_status' => 'Accepted',
                        'note' => 'Verified against the physical document and accepted',
                        'created_at' => $row->created_at ?? $now,
                        'updated_at' => $row->created_at ?? $now,
                    ]);
                }

                if ($row->status === 'Encoded' && $row->encoded_at) {
                    DB::table('entry_events')->insert([
                        'entry_id' => $row->id,
                        'user_id' => $userIdsByUsername[$row->encoded_by] ?? null,
                        'from_status' => 'Accepted',
                        'to_status' => 'Encoded',
                        'note' => 'Encoded',
                        'created_at' => $row->encoded_at,
                        'updated_at' => $row->encoded_at,
                    ]);
                }

                if ($row->status === 'Returned' && $row->returned_at) {
                    DB::table('entry_events')->insert([
                        'entry_id' => $row->id,
                        'user_id' => $userIdsByUsername[$row->returned_by] ?? null,
                        'from_status' => $row->encoded_at ? 'Encoded' : 'Accepted',
                        'to_status' => 'Returned',
                        'note' => $row->return_reason ?? 'Returned',
                        'created_at' => $row->returned_at,
                        'updated_at' => $row->returned_at,
                    ]);
                }
            }
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('entry_events');
    }
};
