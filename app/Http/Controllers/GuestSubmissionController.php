<?php

namespace App\Http\Controllers;

use App\Models\EntryEvent;
use App\Models\Logbook;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class GuestSubmissionController extends Controller
{
    public function create(): Response
    {
        return Inertia::render('guest/submit');
    }

    public function store(Request $request): RedirectResponse
    {
        $validated = $request->validate([
            'student_id' => ['required', 'string', 'max:100'],
            'last_name' => ['required', 'string', 'max:255'],
            'first_name' => ['required', 'string', 'max:255'],
            'sender_name' => ['required', 'string', 'max:255'],
            'location' => ['required', 'string', 'max:255'],
            'program' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'submitted_by_contact' => ['nullable', 'string', 'max:255'],
            'subjects' => ['required', 'array', 'min:1'],
            'subjects.*.doc_type' => ['required', 'string', 'in:Completion,Correction'],
            'subjects.*.subject_code' => ['required', 'string', 'max:100'],
            'subjects.*.subject_title' => ['nullable', 'string', 'max:255'],
            'subjects.*.instructor' => ['nullable', 'string', 'max:255'],
            'subjects.*.school_year' => ['required', 'string', 'max:50'],
            'subjects.*.grade_info' => ['nullable', 'string', 'max:50', 'required_if:subjects.*.doc_type,Completion'],
            'subjects.*.grade_from' => ['nullable', 'string', 'max:25', 'required_if:subjects.*.doc_type,Correction'],
            'subjects.*.grade_to' => ['nullable', 'string', 'max:25', 'required_if:subjects.*.doc_type,Correction'],
        ], [
            'sender_name.required' => 'Please enter who is submitting this record.',
            'location.required' => 'Please enter where this record is being submitted.',
            'subjects.*.subject_code.required' => 'Please enter a subject code.',
            'subjects.*.school_year.required' => 'Please select a term.',
            'subjects.*.grade_info.required_if' => 'Please enter the grade for this completion subject.',
            'subjects.*.grade_from.required_if' => 'Please enter the previous grade (or "Blank").',
            'subjects.*.grade_to.required_if' => 'Please enter the corrected grade.',
        ]);

        $fullName = trim($validated['last_name']).', '.trim($validated['first_name']);
        $now = now();
        $batchId = 'BATCH-'.Str::upper(Str::random(10));

        $rows = [];
        foreach ($validated['subjects'] as $index => $subject) {
            $isCorrection = $subject['doc_type'] === 'Correction';
            $gradeInfo = $isCorrection
                ? trim(($subject['grade_from'] ?? 'Blank')).' to '.trim($subject['grade_to'] ?? '')
                : trim($subject['grade_info'] ?? '');

            $duplicate = Logbook::query()
                ->where('student_id', $validated['student_id'])
                ->where('full_name', $fullName)
                ->where('subject_code', $subject['subject_code'])
                ->where('school_year', $subject['school_year'])
                ->where('doc_type', $subject['doc_type'])
                ->where('grade_info', $gradeInfo)
                ->exists();

            if ($duplicate) {
                throw ValidationException::withMessages([
                    "subjects.{$index}.subject_code" => 'This subject record has already been submitted for this student.',
                ]);
            }

            $rows[] = [
                'student_id' => $validated['student_id'],
                'full_name' => $fullName,
                'program' => $validated['program'] ?? null,
                'department' => $validated['department'] ?? null,
                'email_address' => null,
                'grade_info' => $gradeInfo,
                'grade_from' => $isCorrection ? trim($subject['grade_from'] ?? 'Blank') : null,
                'grade_to' => $isCorrection ? trim($subject['grade_to'] ?? '') : null,
                'subject_code' => $subject['subject_code'],
                'subject_title' => $subject['subject_title'] ?? null,
                'instructor' => $subject['instructor'] ?? null,
                'school_year' => $subject['school_year'],
                'date_received' => $now->toDateString(),
                'sender_name' => $validated['sender_name'],
                'submitted_by_contact' => $validated['submitted_by_contact'] ?? null,
                'location' => $validated['location'],
                'submitted_at' => $now,
                'log_date' => $now->toDateString(),
                'log_timestamp' => $now->format('h:i A'),
                'doc_type' => $subject['doc_type'],
                'file_link' => null,
                'file_name' => $subject['subject_code'].' - '.$subject['doc_type'],
                'uploaded_by' => $validated['sender_name'],
                'batch_id' => $batchId,
                'received_by' => null,
                'received_by_id' => null,
                'received_at' => null,
                'encoded_by' => null,
                'encoded_by_id' => null,
                'encoded_at' => null,
                'flagged_for_return' => 0,
                'returned_by' => null,
                'returned_by_id' => null,
                'returned_at' => null,
                'return_reason' => null,
                'returned_to' => null,
                'remarks' => $isCorrection
                    ? 'Correction from '.($subject['grade_from'] ?? 'Blank').' to '.($subject['grade_to'] ?? '')
                    : null,
                'updated_by' => null,
                'status' => 'Pending',
            ];
        }

        $entries = DB::transaction(function () use ($rows) {
            $created = [];
            foreach ($rows as $row) {
                $entry = Logbook::create($row);
                EntryEvent::create([
                    'entry_id' => $entry->id,
                    'user_id' => null,
                    'from_status' => null,
                    'to_status' => 'Pending',
                    'note' => 'Submitted',
                ]);
                $created[] = $entry;
            }

            return $created;
        });

        return to_route('guest.submit')
            ->with('references', array_map(fn (Logbook $entry) => $entry->reference_no, $entries))
            ->with('toast', [
                'type' => 'success',
                'message' => 'Record submitted. The department will verify it against your physical document.',
            ]);
    }
}
