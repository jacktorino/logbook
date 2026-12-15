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
        $docType = fake()->randomElement(['Completion', 'Completion', 'Correction']);
        $gradeFrom = fake()->randomElement(['Blank', '3.0', '2.5', 'INC']);
        $gradeTo = fake()->randomElement(['1.0', '1.5', '2.0', '2.25']);
        $grade = fake()->randomElement(['1.0', '1.25', '1.5', '1.75', '2.0', '2.25', '2.5', '3.0']);

        return [
            'reference_no' => null,
            'batch_id' => 'BATCH-'.strtoupper(fake()->bothify('########')),
            'firebase_doc_id' => null,
            'student_id' => (string) fake()->numberBetween(20210001, 20259999),
            'full_name' => fake()->name(),
            'program' => fake()->randomElement(['BS Computer Science', 'BS Information Technology', 'BS Information Systems']),
            'department' => fake()->randomElement(['College of Computer Studies', 'College of Engineering']),
            'email_address' => null,
            'grade_info' => $docType === 'Correction' ? "{$gradeFrom} to {$gradeTo}" : $grade,
            'grade_from' => $docType === 'Correction' ? $gradeFrom : null,
            'grade_to' => $docType === 'Correction' ? $gradeTo : null,
            'subject_code' => strtoupper(fake()->bothify('?? ###')),
            'subject_title' => fake()->randomElement(['Introduction to Computing', 'Calculus 1', 'Data Structures', 'Ethics']),
            'instructor' => fake()->name(),
            'school_year' => fake()->randomElement(['1st Semester 2025-2026', '2nd Semester 2025-2026', 'Summer 2026']),
            'date_received' => now()->toDateString(),
            'sender_name' => fake()->randomElement(['Student', 'CAS Office', 'Registrar Office']),
            'submitted_by_contact' => fake()->safeEmail(),
            'location' => fake()->randomElement(['Registrar Office', 'Student Affairs', 'Front Desk']),
            'submitted_at' => now()->subDay(),
            'log_date' => now()->toDateString(),
            'log_timestamp' => now()->format('h:i A'),
            'doc_type' => $docType,
            'file_link' => null,
            'file_name' => 'Completion form',
            'uploaded_by' => 'receiver',
            'received_by' => 'receiver',
            'received_by_id' => null,
            'received_at' => now(),
            'encoded_by' => null,
            'encoded_by_id' => null,
            'encoded_at' => null,
            'flagged_for_return' => 0,
            'returned_by' => null,
            'returned_by_id' => null,
            'returned_at' => null,
            'return_reason' => null,
            'returned_to' => null,
            'remarks' => fake()->optional()->sentence(),
            'updated_by' => 'receiver',
            'batch_upload_id' => null,
            'status' => 'Accepted',
        ];
    }
}
