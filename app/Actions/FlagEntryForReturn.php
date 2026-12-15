<?php

namespace App\Actions;

use App\Models\EntryEvent;
use App\Models\Logbook;
use App\Models\User;
use Illuminate\Validation\ValidationException;

class FlagEntryForReturn
{
    public function __invoke(Logbook $entry, User $actor, ?string $reason = null): Logbook
    {
        if ($entry->status === 'Returned') {
            throw ValidationException::withMessages([
                'status' => 'This entry has already been returned.',
            ]);
        }

        $entry->update([
            'flagged_for_return' => 1,
            'return_reason' => $reason ?: $entry->return_reason,
            'updated_by' => $actor->username,
        ]);

        EntryEvent::create([
            'entry_id' => $entry->id,
            'user_id' => $actor->id,
            'from_status' => $entry->status,
            'to_status' => $entry->status,
            'note' => $reason ? 'Flagged for return: '.$reason : 'Flagged for return',
        ]);

        return $entry->refresh();
    }
}
