<?php

namespace Database\Seeders;

use App\Models\EntryEvent;
use App\Models\Logbook;
use App\Models\User;
use Carbon\CarbonInterface;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

class DatabaseSeeder extends Seeder
{
    public function run(): void
    {
        fake()->seed(12345);
        mt_srand(12345);

        $admin = User::query()->updateOrCreate(
            ['username' => 'admin'],
            [
                'name' => 'Ana Marie Reyes',
                'email' => 'admin@logbook.test',
                'role' => 'admin',
                'password' => Hash::make('12345'),
            ],
        );

        $receiver = User::query()->updateOrCreate(
            ['username' => 'receiver'],
            [
                'name' => 'Jose Miguel Santos',
                'email' => 'receiver@logbook.test',
                'role' => 'receiver',
                'password' => Hash::make('12345'),
            ],
        );

        $encoder = User::query()->updateOrCreate(
            ['username' => 'encoder'],
            [
                'name' => 'Rosa Dela Pena',
                'email' => 'encoder@logbook.test',
                'role' => 'encoder',
                'password' => Hash::make('12345'),
            ],
        );

        User::query()->where('username', 'marielle')->delete();

        EntryEvent::query()->delete();
        Logbook::withTrashed()->forceDelete();

        $firstNames = [
            'Juan', 'Maria Clara', 'Jose', 'Ana Marie', 'Pedro', 'Rosa', 'Miguel', 'Katrina',
            'Paolo', 'Angelica', 'Mark Joseph', 'Jenny Rose', 'Carlo', 'Divine', 'Rafael',
            'Shaira', 'Jerome', 'May Ann', 'Christian', 'Lovely', 'Rhea', 'Arnel', 'Jayson',
            'Melanie', 'Renato', 'Charmaine', 'Alvin', 'Kristine', 'Marco', 'Bernadette',
        ];
        $lastNames = [
            'Dela Cruz', 'Santos', 'Reyes', 'Garcia', 'Mendoza', 'Torres', 'Flores', 'Ramos',
            'Aquino', 'Navarro', 'Salazar', 'Mercado', 'Aguilar', 'Cortez', 'del Rosario',
            'Marquez', 'Velasco', 'Domingo', 'Fernandez', 'Gonzales', 'Lopez', 'Perez',
            'Rivera', 'Santiago', 'Villanueva', 'Zamora', 'Padilla', 'Ocampo', 'Manalo', 'Arias',
        ];
        $subjects = [
            ['CS 101', 'Introduction to Computing'],
            ['CS 102', 'Computer Programming 1'],
            ['CS 104', 'Data Structures and Algorithms'],
            ['MATH 21', 'Calculus 1'],
            ['MATH 22', 'Calculus 2'],
            ['GE ARTS', 'Art Appreciation'],
            ['GE STS', 'Science, Technology and Society'],
            ['ENG 101', 'Purposive Communication'],
            ['IT 105', 'Platform Technologies'],
            ['PATHFIT 2', 'Exercise and Wellness'],
            ['FIL 101', 'Pagbasa at Pagsulat sa Iba’t Ibang Disiplina'],
            ['SOC SCI 1', 'Understanding the Self'],
        ];
        $programs = [
            ['BS Computer Science', 'College of Computer Studies'],
            ['BS Information Technology', 'College of Computer Studies'],
            ['BS Information Systems', 'College of Computer Studies'],
            ['BS Civil Engineering', 'College of Engineering'],
            ['BS Psychology', 'College of Arts and Sciences'],
        ];
        $instructors = [
            'Dr. Leonardo Bautista', 'Prof. Maria Teresa Aquino', 'Dr. Ricardo Villanueva',
            'Prof. Grace Mendoza', 'Dr. Antonio Santiago', 'Prof. Lorna Flores',
            'Dr. Ernesto Ocampo', 'Prof. Diana Reyes',
        ];
        $returnReasons = [
            'Missing signature on the form',
            'Wrong grade encoded on the submitted form',
            'Incomplete requirements',
            'Details do not match the student record',
            'Missing instructor signature',
        ];
        $grades = ['1.0', '1.25', '1.5', '1.75', '2.0', '2.25', '2.5', '3.0'];

        $termFor = function (CarbonInterface $date): string {
            if ($date->month >= 9) {
                return "1st Semester {$date->year}-".($date->year + 1);
            }
            if ($date->month >= 6) {
                return "Summer {$date->year}";
            }

            return '2nd Semester '.($date->year - 1)."-{$date->year}";
        };

        $payloads = [];
        $batchSequence = 0;
        $now = now();

        while (count($payloads) < 300) {
            $batchSequence++;
            $batchId = 'BATCH-'.str_pad((string) $batchSequence, 6, '0', STR_PAD_LEFT);
            $subjectCount = fake()->randomElement([1, 1, 1, 2, 2, 3]);

            $roll = mt_rand(1, 100);
            $status = $roll <= 12 ? 'Pending' : ($roll <= 45 ? 'Accepted' : ($roll <= 90 ? 'Encoded' : 'Returned'));

            $daysAgoRange = match ($status) {
                'Pending' => [0, 30],
                'Accepted' => [1, 180],
                'Encoded' => [3, 365],
                default => [5, 365],
            };

            $submittedAt = $now->copy()
                ->subDays(mt_rand($daysAgoRange[0], $daysAgoRange[1]))
                ->setTime(mt_rand(8, 17), mt_rand(0, 59));
            if ($submittedAt->greaterThan($now)) {
                $submittedAt = $now->copy()->subMinutes(mt_rand(15, 180));
            }

            $studentNumber = (string) mt_rand(20210001, 20259999);
            $studentName = fake()->randomElement($lastNames).', '.fake()->randomElement($firstNames);
            [$program, $department] = fake()->randomElement($programs);
            $sender = fake()->randomElement(['Student', 'Student', 'Student', 'CAS Office', 'Registrar Office']);
            $location = $sender === 'CAS Office' ? 'CAS Office Counter' : ($sender === 'Registrar Office' ? 'Registrar Office' : 'Front Desk');
            $contact = $sender === 'Student'
                ? Str::lower(str_replace(' ', '.', $studentName)).'@student.edu.ph'
                : Str::lower(str_replace(' ', '.', $sender)).'@logbook.test';

            $receivedAt = $status === 'Pending' ? null : $submittedAt->copy()->addMinutes(mt_rand(30, 2880));
            if ($receivedAt && $receivedAt->greaterThan($now)) {
                $receivedAt = $now->copy()->subMinutes(mt_rand(30, 600));
            }

            $encodedAt = $status === 'Encoded' ? $receivedAt->copy()->addMinutes(mt_rand(120, 4320)) : null;
            if ($encodedAt && $encodedAt->greaterThan($now)) {
                $encodedAt = $now->copy()->subMinutes(mt_rand(10, 300));
            }

            $returnedAt = $status === 'Returned'
                ? ($encodedAt ? $encodedAt->copy()->addMinutes(mt_rand(180, 4320)) : $receivedAt->copy()->addMinutes(mt_rand(180, 4320)))
                : null;
            if ($returnedAt && $returnedAt->greaterThan($now)) {
                $returnedAt = $now->copy()->subMinutes(mt_rand(10, 300));
            }

            $flagged = $status === 'Returned' || ($status === 'Accepted' && mt_rand(1, 100) <= 15);
            $returnReason = $status === 'Returned' || $flagged ? fake()->randomElement($returnReasons) : null;

            $chosenSubjects = fake()->randomElements($subjects, $subjectCount);

            foreach ($chosenSubjects as [$subjectCode, $subjectTitle]) {
                $isCorrection = mt_rand(1, 100) <= 20;
                $gradeFrom = fake()->randomElement(['Blank', '3.0', '2.5', 'INC', '5.0']);
                $gradeTo = fake()->randomElement(['1.0', '1.5', '2.0', '2.25']);
                $grade = fake()->randomElement($grades);

                $payloads[] = [
                    'batch_id' => $batchId,
                    'student_id' => $studentNumber,
                    'full_name' => $studentName,
                    'program' => $program,
                    'department' => $department,
                    'email_address' => null,
                    'grade_info' => $isCorrection ? "{$gradeFrom} to {$gradeTo}" : $grade,
                    'grade_from' => $isCorrection ? $gradeFrom : null,
                    'grade_to' => $isCorrection ? $gradeTo : null,
                    'subject_code' => $subjectCode,
                    'subject_title' => $subjectTitle,
                    'instructor' => fake()->randomElement($instructors),
                    'school_year' => $termFor($submittedAt),
                    'date_received' => $receivedAt?->toDateString() ?? $submittedAt->toDateString(),
                    'sender_name' => $sender,
                    'submitted_by_contact' => $contact,
                    'location' => $location,
                    'submitted_at' => $submittedAt,
                    'log_date' => $submittedAt->toDateString(),
                    'log_timestamp' => $submittedAt->format('h:i A'),
                    'doc_type' => $isCorrection ? 'Correction' : 'Completion',
                    'file_link' => null,
                    'file_name' => $subjectCode.' - '.($isCorrection ? 'Correction' : 'Completion'),
                    'uploaded_by' => $sender,
                    'received_by' => $receivedAt ? $receiver->username : null,
                    'received_by_id' => $receivedAt ? $receiver->id : null,
                    'received_at' => $receivedAt,
                    'encoded_by' => $encodedAt ? $encoder->username : null,
                    'encoded_by_id' => $encodedAt ? $encoder->id : null,
                    'encoded_at' => $encodedAt,
                    'flagged_for_return' => $flagged ? 1 : 0,
                    'returned_by' => $returnedAt ? $receiver->username : null,
                    'returned_by_id' => $returnedAt ? $receiver->id : null,
                    'returned_at' => $returnedAt,
                    'return_reason' => $returnedAt ? $returnReason : ($flagged ? $returnReason : null),
                    'returned_to' => $returnedAt ? $studentName : null,
                    'remarks' => $isCorrection ? "Correction from {$gradeFrom} to {$gradeTo}" : null,
                    'updated_by' => $returnedAt ? $receiver->username : ($encodedAt ? $encoder->username : ($receivedAt ? $receiver->username : null)),
                    'batch_upload_id' => $batchId,
                    'status' => $status,
                    '_submittedAt' => $submittedAt,
                    '_receivedAt' => $receivedAt,
                    '_encodedAt' => $encodedAt,
                    '_returnedAt' => $returnedAt,
                    '_flagged' => $flagged,
                ];
            }
        }

        usort($payloads, fn ($a, $b) => $a['_submittedAt'] <=> $b['_submittedAt']);

        $counters = [];
        foreach ($payloads as $payload) {
            $submittedAt = $payload['_submittedAt'];
            $year = $submittedAt->year;
            $counters[$year] = ($counters[$year] ?? 0) + 1;
            $referenceNo = 'LB-'.$year.'-'.str_pad((string) $counters[$year], 6, '0', STR_PAD_LEFT);

            $flagged = $payload['_flagged'];
            $receivedAt = $payload['_receivedAt'];
            $encodedAt = $payload['_encodedAt'];
            $returnedAt = $payload['_returnedAt'];
            unset($payload['_submittedAt'], $payload['_receivedAt'], $payload['_encodedAt'], $payload['_returnedAt'], $payload['_flagged']);

            $entry = Logbook::create([
                ...$payload,
                'reference_no' => $referenceNo,
            ]);
            $entry->forceFill([
                'created_at' => $submittedAt,
                'updated_at' => $returnedAt ?? $encodedAt ?? $receivedAt ?? $submittedAt,
            ])->save();

            $events = [
                ['user_id' => null, 'from_status' => null, 'to_status' => 'Pending', 'note' => 'Submitted', 'at' => $submittedAt],
            ];
            if ($receivedAt) {
                $events[] = ['user_id' => $receiver->id, 'from_status' => 'Pending', 'to_status' => 'Accepted', 'note' => 'Verified against the physical document and accepted', 'at' => $receivedAt];
            }
            if ($flagged && ! $returnedAt) {
                $events[] = ['user_id' => $receiver->id, 'from_status' => $entry->status, 'to_status' => $entry->status, 'note' => 'Flagged for return: '.($payload['return_reason'] ?? ''), 'at' => $receivedAt ?? $submittedAt];
            }
            if ($encodedAt) {
                $events[] = ['user_id' => $encoder->id, 'from_status' => 'Accepted', 'to_status' => 'Encoded', 'note' => 'Encoded', 'at' => $encodedAt];
            }
            if ($returnedAt) {
                $events[] = ['user_id' => $receiver->id, 'from_status' => $encodedAt ? 'Encoded' : 'Accepted', 'to_status' => 'Returned', 'note' => 'Returned to '.$payload['returned_to'].': '.$payload['return_reason'], 'at' => $returnedAt];
            }

            foreach ($events as $event) {
                $model = new EntryEvent([
                    'entry_id' => $entry->id,
                    'user_id' => $event['user_id'],
                    'from_status' => $event['from_status'],
                    'to_status' => $event['to_status'],
                    'note' => $event['note'],
                ]);
                $model->created_at = $event['at'];
                $model->updated_at = $event['at'];
                $model->save();
            }
        }
    }
}
