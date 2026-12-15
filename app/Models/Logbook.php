<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Factories\HasFactory;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * @property int $id
 * @property string|null $firebase_doc_id
 * @property string $student_id
 * @property string $full_name
 * @property string|null $email_address
 * @property string $grade_info
 * @property string $subject_code
 * @property string $school_year
 * @property string $date_received
 * @property string $sender_name
 * @property string|null $location
 * @property string|null $submitted_at
 * @property string|null $log_date
 * @property string|null $log_timestamp
 * @property string $doc_type
 * @property string|null $file_link
 * @property string $file_name
 * @property string $uploaded_by
 * @property string|null $received_by
 * @property string|null $received_at
 * @property string|null $encoded_by
 * @property string|null $encoded_at
 * @property int $flagged_for_return
 * @property string|null $returned_by
 * @property string|null $returned_at
 * @property string|null $remarks
 * @property string|null $updated_by
 * @property string|null $batch_upload_id
 * @property string $status
 */
class Logbook extends Model
{
    /** @use HasFactory<\Database\Factories\LogbookFactory> */
    use HasFactory;

    /**
     * @var list<string>
     */
    protected $fillable = [
        'firebase_doc_id',
        'student_id',
        'full_name',
        'email_address',
        'grade_info',
        'subject_code',
        'school_year',
        'date_received',
        'sender_name',
        'location',
        'submitted_at',
        'log_date',
        'log_timestamp',
        'doc_type',
        'file_link',
        'file_name',
        'uploaded_by',
        'received_by',
        'received_at',
        'encoded_by',
        'encoded_at',
        'flagged_for_return',
        'returned_by',
        'returned_at',
        'remarks',
        'updated_by',
        'batch_upload_id',
        'status',
    ];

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
}
