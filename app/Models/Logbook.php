<?php

namespace App\Models;

use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;
use Illuminate\Database\Eloquent\SoftDeletes;

/**
 * @property int $id
 * @property string|null $reference_no
 * @property string|null $batch_id
 * @property string|null $firebase_doc_id
 * @property string $student_id
 * @property string $full_name
 * @property string|null $program
 * @property string|null $department
 * @property string|null $email_address
 * @property string $grade_info
 * @property string|null $grade_from
 * @property string|null $grade_to
 * @property string $subject_code
 * @property string|null $subject_title
 * @property string|null $instructor
 * @property string $school_year
 * @property string $date_received
 * @property string $sender_name
 * @property string|null $submitted_by_contact
 * @property string|null $location
 * @property string|null $submitted_at
 * @property string|null $log_date
 * @property string|null $log_timestamp
 * @property string $doc_type
 * @property string|null $file_link
 * @property string $file_name
 * @property string $uploaded_by
 * @property string|null $received_by
 * @property int|null $received_by_id
 * @property string|null $received_at
 * @property string|null $encoded_by
 * @property int|null $encoded_by_id
 * @property string|null $encoded_at
 * @property int $flagged_for_return
 * @property string|null $returned_by
 * @property int|null $returned_by_id
 * @property string|null $returned_at
 * @property string|null $return_reason
 * @property string|null $returned_to
 * @property string|null $remarks
 * @property string|null $updated_by
 * @property string|null $batch_upload_id
 * @property string $status
 */
class Logbook extends Model
{
    /** @use HasFactory<\Database\Factories\LogbookFactory> */
    use HasFactory, SoftDeletes;

    protected $table = 'logbook_entries';

    /**
     * @var list<string>
     */
    protected $fillable = [
        'reference_no',
        'batch_id',
        'firebase_doc_id',
        'student_id',
        'full_name',
        'program',
        'department',
        'email_address',
        'grade_info',
        'grade_from',
        'grade_to',
        'subject_code',
        'subject_title',
        'instructor',
        'school_year',
        'date_received',
        'sender_name',
        'submitted_by_contact',
        'location',
        'submitted_at',
        'log_date',
        'log_timestamp',
        'doc_type',
        'file_link',
        'file_name',
        'uploaded_by',
        'received_by',
        'received_by_id',
        'received_at',
        'encoded_by',
        'encoded_by_id',
        'encoded_at',
        'flagged_for_return',
        'returned_by',
        'returned_by_id',
        'returned_at',
        'return_reason',
        'returned_to',
        'remarks',
        'updated_by',
        'batch_upload_id',
        'status',
    ];

    protected static function booted(): void
    {
        static::creating(function (Logbook $entry) {
            if (empty($entry->reference_no)) {
                $entry->reference_no = self::generateReferenceNo($entry->submitted_at);
            }
            if (empty($entry->batch_id)) {
                $entry->batch_id = $entry->batch_upload_id ?: $entry->reference_no;
            }
        });
    }

    public static function generateReferenceNo(mixed $date = null): string
    {
        $carbon = $date instanceof CarbonInterface ? $date : now();
        if (is_string($date) && $date !== '') {
            $carbon = \Illuminate\Support\Carbon::parse($date);
        }

        $year = $carbon->year;
        $prefix = 'LB-'.$year.'-';

        do {
            $count = self::withTrashed()->where('reference_no', 'like', $prefix.'%')->count();
            $reference = $prefix.str_pad((string) ($count + 1), 6, '0', STR_PAD_LEFT);
        } while (self::withTrashed()->where('reference_no', $reference)->exists());

        return $reference;
    }

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'submitted_at' => 'datetime',
            'log_date' => 'date',
            'flagged_for_return' => 'integer',
            'received_at' => 'datetime',
            'encoded_at' => 'datetime',
            'returned_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function uploader(): BelongsTo
    {
        return $this->belongsTo(User::class, 'uploaded_by', 'username');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function receiver(): BelongsTo
    {
        return $this->belongsTo(User::class, 'received_by_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function encoder(): BelongsTo
    {
        return $this->belongsTo(User::class, 'encoded_by_id');
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function returner(): BelongsTo
    {
        return $this->belongsTo(User::class, 'returned_by_id');
    }

    /**
     * @return HasMany<EntryEvent, $this>
     */
    public function events(): HasMany
    {
        return $this->hasMany(EntryEvent::class, 'entry_id')->orderBy('created_at')->orderBy('id');
    }
}
