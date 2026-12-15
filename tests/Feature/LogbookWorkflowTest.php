<?php

use App\Models\Logbook;
use App\Models\User;

test('guests can submit multiple subjects in one record', function () {
    $response = $this->post(route('guest.submit.store'), [
        'student_id' => '23050001',
        'last_name' => 'Dela Cruz',
        'first_name' => 'Juan',
        'sender_name' => 'Student',
        'location' => 'Front Desk',
        'subjects' => [
            [
                'doc_type' => 'Completion',
                'subject_code' => 'GE ARTS',
                'school_year' => '1st Semester 2025-2026',
                'grade_info' => '1.0',
                'grade_from' => '',
                'grade_to' => '',
            ],
            [
                'doc_type' => 'Correction',
                'subject_code' => 'MATH 101',
                'school_year' => '1st Semester 2025-2026',
                'grade_info' => '',
                'grade_from' => 'Blank',
                'grade_to' => '2.0',
            ],
        ],
    ]);

    $response->assertRedirect(route('guest.submit'));
    $this->assertSame(2, Logbook::query()->count());
    $this->assertDatabaseHas('logbooks', [
        'student_id' => '23050001',
        'full_name' => 'Dela Cruz, Juan',
        'doc_type' => 'Completion',
        'grade_info' => '1.0',
        'school_year' => '1st Semester 2025-2026',
        'sender_name' => 'Student',
        'status' => 'Pending',
    ]);
    $this->assertDatabaseHas('logbooks', [
        'student_id' => '23050001',
        'full_name' => 'Dela Cruz, Juan',
        'doc_type' => 'Correction',
        'grade_info' => 'Blank to 2.0',
        'status' => 'Pending',
    ]);
});

test('correction subjects require from and to grades', function () {
    $response = $this->post(route('guest.submit.store'), [
        'student_id' => '23050002',
        'last_name' => 'Santos',
        'first_name' => 'Maria',
        'sender_name' => 'CAS Office',
        'location' => 'Front Desk',
        'subjects' => [
            [
                'doc_type' => 'Correction',
                'subject_code' => 'GE STS',
                'school_year' => 'Summer 2025',
                'grade_info' => '',
                'grade_from' => '',
                'grade_to' => '',
            ],
        ],
    ]);

    $response->assertSessionHasErrors([
        'subjects.0.grade_from',
        'subjects.0.grade_to',
    ]);
    $this->assertSame(0, Logbook::query()->count());
});

test('receiver accepts a pending submission and encoder encodes it', function () {
    $receiver = User::factory()->receiver()->create(['username' => 'receiver1']);
    $encoder = User::factory()->encoder()->create(['username' => 'encoder1']);

    $logbook = Logbook::factory()->create([
        'student_id' => '23050003',
        'full_name' => 'Reyes, Pedro',
        'sender_name' => 'Student',
        'uploaded_by' => 'Student',
        'received_by' => null,
        'received_at' => null,
        'encoded_by' => null,
        'encoded_at' => null,
        'status' => 'Pending',
        'flagged_for_return' => 0,
    ]);

    $this->actingAs($encoder)
        ->patch(route('logbooks.encode', $logbook))
        ->assertRedirect();
    $this->assertSame('Pending', $logbook->refresh()->status);

    $this->actingAs($receiver)
        ->patch(route('logbooks.receive', $logbook))
        ->assertRedirect();
    $logbook->refresh();
    expect($logbook->status)->toBe('Received')
        ->and($logbook->received_by)->toBe('receiver1')
        ->and($logbook->received_at)->not->toBeNull();

    $this->actingAs($encoder)
        ->patch(route('logbooks.encode', $logbook))
        ->assertRedirect();
    $logbook->refresh();
    expect($logbook->status)->toBe('Encoded')
        ->and($logbook->encoded_by)->toBe('encoder1')
        ->and($logbook->encoded_at)->not->toBeNull();
});

test('flagging marks a document as needing return without returning it', function () {
    $receiver = User::factory()->receiver()->create(['username' => 'receiver2']);

    $logbook = Logbook::factory()->create([
        'received_by' => 'receiver2',
        'status' => 'Received',
        'flagged_for_return' => 0,
    ]);

    $this->actingAs($receiver)
        ->patch(route('logbooks.flag', $logbook))
        ->assertRedirect();

    $logbook->refresh();
    expect($logbook->flagged_for_return)->toBe(1)
        ->and($logbook->status)->toBe('Received')
        ->and($logbook->returned_at)->toBeNull();

    $this->actingAs($receiver)
        ->patch(route('logbooks.return', $logbook))
        ->assertRedirect();

    $logbook->refresh();
    expect($logbook->status)->toBe('Returned')
        ->and($logbook->returned_by)->toBe('receiver2')
        ->and($logbook->returned_at)->not->toBeNull();
});

test('staff can log a document from its details without a file', function () {
    $receiver = User::factory()->receiver()->create(['username' => 'receiver3']);

    $response = $this->actingAs($receiver)->post(route('logbooks.store'), [
        'student_id' => '23050004',
        'full_name' => 'Dela Cruz, Juan',
        'grade_info' => '1.0',
        'subject_code' => 'GE ARTS',
        'school_year' => '1st Semester 2025-2026',
        'date_received' => now()->toDateString(),
        'sender_name' => 'Student',
        'location' => 'Front Desk',
        'doc_type' => 'Completion',
        'status' => 'Received',
    ]);

    $response->assertRedirect(route('logbooks.index'));
    $this->assertDatabaseHas('logbooks', [
        'student_id' => '23050004',
        'full_name' => 'Dela Cruz, Juan',
        'file_name' => 'GE ARTS - Completion',
        'received_by' => 'receiver3',
        'status' => 'Received',
    ]);
});
