<?php

namespace App\Actions;

use App\Models\EntryEvent;
use App\Models\Logbook;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class EncodeEntry
{
    public function __invoke(Logbook $entry, User $actor, ?string $note = null): Logbook
    {
        if ($entry->status === 'Returned' || $entry->flagged_for_return) {
            throw ValidationException::withMessages([
                'status' => 'Returned or flagged entries cannot be encoded.',
            ]);
        }

        if ($entry->status !== 'Accepted' || ! $entry->received_by) {
            throw ValidationException::withMessages([
                'status' => 'Only accepted entries can be encoded. Verify and accept the entry first.',
            ]);
        }

        $entry->update([
            'status' => 'Encoded',
            'encoded_by' => $actor->username,
            'encoded_by_id' => $actor->id,
            'encoded_at' => now(),
            'updated_by' => $actor->username,
        ]);

        EntryEvent::create([
            'entry_id' => $entry->id,
            'user_id' => $actor->id,
            'from_status' => 'Accepted',
            'to_status' => 'Encoded',
            'note' => $note ?: 'Encoded',
        ]);

        return $entry->refresh();
    }
}
