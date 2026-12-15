<?php

namespace App\Actions;

use App\Models\EntryEvent;
use App\Models\Logbook;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class AcceptEntry
{
    public function __invoke(Logbook $entry, User $actor, ?string $note = null): Logbook
    {
        if ($entry->status !== 'Pending' || $entry->received_by) {
            throw ValidationException::withMessages([
                'status' => 'Only pending entries can be accepted.',
            ]);
        }

        if ($entry->flagged_for_return) {
            throw ValidationException::withMessages([
                'status' => 'This entry is flagged for return and cannot be accepted.',
            ]);
        }

        $from = $entry->status;
        $now = now();

        $entry->update([
            'status' => 'Accepted',
            'received_by' => $actor->username,
            'received_by_id' => $actor->id,
            'received_at' => $now,
            'date_received' => $now->toDateString(),
            'log_date' => $now->toDateString(),
            'log_timestamp' => $now->format('h:i A'),
            'submitted_at' => $entry->submitted_at ?: $now,
            'updated_by' => $actor->username,
        ]);

        EntryEvent::create([
            'entry_id' => $entry->id,
            'user_id' => $actor->id,
            'from_status' => $from,
            'to_status' => 'Accepted',
            'note' => $note ?: 'Verified against the physical document and accepted',
        ]);

        return $entry->refresh();
    }
}
