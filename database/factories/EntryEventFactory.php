<?php

namespace Database\Factories;

use App\Models\EntryEvent;
use App\Models\Logbook;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<EntryEvent>
 */
class EntryEventFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'entry_id' => Logbook::factory(),
            'user_id' => null,
            'from_status' => null,
            'to_status' => 'Pending',
            'note' => 'Submitted',
        ];
    }
}
