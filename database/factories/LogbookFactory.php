<?php

namespace Database\Factories;

use App\Models\Logbook;
use Illuminate\Database\Eloquent\Factories\Factory;

/**
 * @extends Factory<Logbook>
 */
class LogbookFactory extends Factory
{
    /**
     * @return array<string, mixed>
     */
    public function definition(): array
    {
        return [
            'firebase_doc_id' => fake()->optional()->uuid(),
            'student_id' => (string) fake()->numberBetween(100000, 999999),
            'full_name' => fake()->name(),
            'email_address' => fake()->safeEmail(),
            'grade_info' => fake()->randomElement(['1st Sem', '2nd Sem', 'Summer']),
            'subject_code' => strtoupper(fake()->bothify('???###')),
            'school_year' => '2025-2026',
            'date_received' => now()->toDateString(),
            'sender_name' => fake()->name(),
            'location' => fake()->randomElement(['Registrar Office', 'Student Affairs', 'Front Desk']),
            'submitted_at' => now()->subDay(),
            'log_date' => now()->toDateString(),
            'log_timestamp' => now()->format('h:i A'),
            'doc_type' => fake()->randomElement(['Grade Sheet', 'Form 137', 'TOR']),
            'file_link' => null,
            'file_name' => fake()->lexify('document-????').'.pdf',
            'uploaded_by' => 'receiver',
            'received_by' => 'receiver',
            'received_at' => now(),
            'encoded_by' => null,
            'encoded_at' => null,
            'flagged_for_return' => 0,
            'returned_by' => null,
            'returned_at' => null,
            'remarks' => fake()->optional()->sentence(),
            'updated_by' => 'receiver',
            'batch_upload_id' => null,
            'status' => 'Received',
        ];
    }
}
