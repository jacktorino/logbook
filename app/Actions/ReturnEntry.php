<?php

namespace App\Actions;

use App\Models\EntryEvent;
use App\Models\Logbook;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class ReturnEntry
{
    public function __invoke(Logbook $entry, User $actor, string $reason, string $returnedTo, ?string $note = null): Logbook
    {
        if ($entry->status === 'Returned') {
            throw ValidationException::withMessages([
                'status' => 'This entry has already been returned.',
            ]);
        }

        if (trim($reason) === '') {
            throw ValidationException::withMessages([
                'return_reason' => 'A return reason is required.',
            ]);
        }

        if (trim($returnedTo) === '') {
            throw ValidationException::withMessages([
                'returned_to' => 'Who or where the document was returned to is required.',
            ]);
        }

        $from = $entry->status;

        $entry->update([
            'status' => 'Returned',
            'flagged_for_return' => 1,
            'returned_by' => $actor->username,
            'returned_by_id' => $actor->id,
            'returned_at' => now(),
            'return_reason' => trim($reason),
            'returned_to' => trim($returnedTo),
            'updated_by' => $actor->username,
        ]);

        EntryEvent::create([
            'entry_id' => $entry->id,
            'user_id' => $actor->id,
            'from_status' => $from,
            'to_status' => 'Returned',
            'note' => $note ?: ('Returned to '.$returnedTo.': '.$reason),
        ]);

        return $entry->refresh();
    }
}
