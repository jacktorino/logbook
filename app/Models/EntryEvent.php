<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property int $entry_id
 * @property int|null $user_id
 * @property string|null $from_status
 * @property string $to_status
 * @property string|null $note
 */
class EntryEvent extends Model
{
    /** @use HasFactory<\Database\Factories\EntryEventFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'entry_id',
        'user_id',
        'from_status',
        'to_status',
        'note',
    ];

    /**
     * @return BelongsTo<Logbook, $this>
     */
    public function entry(): BelongsTo
    {
        return $this->belongsTo(Logbook::class, 'entry_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }
}
