<?php

namespace Database\Seeders;

use App\Models\Logbook;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        $admin = User::query()->updateOrCreate(
            ['username' => 'admin'],
            [
                'name' => 'Administrator',
                'email' => 'admin@logbook.test',
                'role' => 'admin',
                'password' => Hash::make('12345'),
            ],
        );

        $receiver = User::query()->updateOrCreate(
            ['username' => 'receiver'],
            [
                'name' => 'Receiver',
                'email' => 'receiver@logbook.test',
                'role' => 'receiver',
                'password' => Hash::make('12345'),
            ],
        );

        $encoder = User::query()->updateOrCreate(
            ['username' => 'encoder'],
            [
                'name' => 'Encoder',
                'email' => 'encoder@logbook.test',
                'role' => 'encoder',
                'password' => Hash::make('12345'),
            ],
        );

        User::query()->updateOrCreate(
            ['username' => 'marielle'],
            [
                'name' => 'Marielle',
                'email' => 'marielle@logbook.test',
                'role' => 'encoder',
                'password' => Hash::make('12345'),
            ],
        );

        Logbook::query()->whereIn('student_id', ['2024-001', '2024-002', '2024-003'])->delete();

        Logbook::query()->updateOrCreate(
            [
                'student_id' => '2024-001',
                'full_name' => 'Dela Cruz, Juan',
                'subject_code' => 'MATH 101',
                'school_year' => '1st Semester 2025-2026',
                'doc_type' => 'Completion',
                'grade_info' => '1.0',
            ],
            [
                'email_address' => null,
                'date_received' => '2026-12-10',
                'sender_name' => 'Student',
                'location' => 'Registrar Office',
                'submitted_at' => '2026-12-10 09:45:00',
                'log_date' => '2026-12-10',
                'log_timestamp' => '10:30 AM',
                'received_at' => '2026-12-10 10:30:00',
                'file_name' => 'MATH 101 - Completion',
                'file_link' => null,
                'uploaded_by' => 'Student',
                'received_by' => $receiver->username,
                'encoded_by' => $encoder->username,
                'encoded_at' => '2026-12-11 09:15:00',
                'updated_by' => $encoder->username,
                'flagged_for_return' => 0,
                'status' => 'Encoded',
                'remarks' => 'Sample encoded record',
            ],
        );

        Logbook::query()->updateOrCreate(
            [
                'student_id' => '2024-002',
                'full_name' => 'Santos, Maria',
                'subject_code' => 'ENG 101',
                'school_year' => 'Summer 2025',
                'doc_type' => 'Completion',
                'grade_info' => '1.6',
            ],
            [
                'email_address' => null,
                'date_received' => '2026-12-12',
                'sender_name' => 'CAS Office',
                'location' => 'Front Desk',
                'submitted_at' => '2026-12-12 13:30:00',
                'log_date' => '2026-12-12',
                'log_timestamp' => '2:00 PM',
                'received_at' => '2026-12-12 14:00:00',
                'file_name' => 'ENG 101 - Completion',
                'file_link' => null,
                'uploaded_by' => 'CAS Office',
                'received_by' => $receiver->username,
                'encoded_by' => null,
                'encoded_at' => null,
                'updated_by' => $receiver->username,
                'flagged_for_return' => 1,
                'returned_by' => null,
                'returned_at' => null,
                'status' => 'Received',
                'remarks' => 'Missing signature - needs return',
            ],
        );

        Logbook::query()->updateOrCreate(
            [
                'student_id' => '2024-003',
                'full_name' => 'Reyes, Pedro',
                'subject_code' => 'SCI 101',
                'school_year' => '2nd Semester 2025-2026',
                'doc_type' => 'Completion',
                'grade_info' => '2.5',
            ],
            [
                'email_address' => null,
                'date_received' => '2026-12-15',
                'sender_name' => 'Student',
                'location' => 'Front Desk',
                'submitted_at' => now()->year === 2026 && now()->month === 12 && now()->day === 15
                    ? now()->setTime(8, 20)
                    : now(),
                'log_date' => now()->toDateString(),
                'log_timestamp' => now()->format('h:i A'),
                'received_at' => null,
                'file_name' => 'SCI 101 - Completion',
                'file_link' => null,
                'uploaded_by' => 'Student',
                'received_by' => null,
                'encoded_by' => null,
                'encoded_at' => null,
                'updated_by' => null,
                'flagged_for_return' => 0,
                'status' => 'Pending',
                'remarks' => 'Submitted through the guest form',
            ],
        );
    }
}
