<?php

namespace App\Http\Controllers;

use App\Actions\AcceptEntry;
use App\Actions\EncodeEntry;
use App\Actions\FlagEntryForReturn;
use App\Actions\ReturnEntry;
use App\Models\EntryEvent;
use App\Models\Logbook;
use App\Models\User;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

class LogbookController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $period = $request->input('period') === 'today' ? 'today' : 'all';
        $today = now()->toDateString();

        $baseQuery = $this->scopedQuery($user);

        $inPeriod = fn (string $column) => function ($q) use ($period, $today, $column) {
            if ($period === 'today') {
                $q->whereDate($column, $today);
            }
        };

        $counts = [
            'all' => (clone $baseQuery)->count(),
            'pending' => (clone $baseQuery)->where('status', 'Pending')->when($period === 'today', $inPeriod('submitted_at'))->count(),
            'submitted' => (clone $baseQuery)->where('status', 'Pending')->when($period === 'today', $inPeriod('submitted_at'))->count(),
            'accepted' => (clone $baseQuery)->where('status', 'Accepted')->when($period === 'today', $inPeriod('received_at'))->count(),
            'received' => (clone $baseQuery)->where('status', 'Accepted')->when($period === 'today', $inPeriod('received_at'))->count(),
            'encoded' => (clone $baseQuery)->where('status', 'Encoded')->when($period === 'today', $inPeriod('encoded_at'))->count(),
            'returned' => (clone $baseQuery)->where('status', 'Returned')->when($period === 'today', $inPeriod('returned_at'))->count(),
            'needs_return' => (clone $baseQuery)->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count(),
            'flagged' => (clone $baseQuery)->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count(),
        ];

        $query = (clone $baseQuery)
            ->leftJoin('users as receiver_users', 'receiver_users.username', '=', 'logbook_entries.received_by')
            ->select('logbook_entries.*', 'receiver_users.name as receiver_name')
            ->with(['events.user']);

        $sort = $request->string('sort')->toString();
        $sortable = ['submitted_at', 'log_date', 'reference_no', 'student_id', 'grade_info', 'encoded_at', 'received_at'];
        if (in_array($sort, $sortable, true)) {
            $direction = $request->string('dir')->toString() === 'asc' ? 'asc' : 'desc';
            $query->orderBy('logbook_entries.'.$sort, $direction)->orderByDesc('logbook_entries.id');
        } else {
            $query->orderByDesc('logbook_entries.log_date')->orderByDesc('logbook_entries.id');
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('logbook_entries.student_id', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.full_name', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.subject_code', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.doc_type', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.sender_name', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.location', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.reference_no', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.program', 'like', "%{$search}%")
                    ->orWhere('logbook_entries.department', 'like', "%{$search}%");
            });
        }

        $status = $request->string('status')->toString();
        if ($status === 'Received') {
            $status = 'Accepted';
        }
        if ($status) {
            $query->where('logbook_entries.status', $status);
        }

        $needsReturn = $request->boolean('flagged') || $request->boolean('needs_return');
        if ($needsReturn) {
            $query->where('logbook_entries.flagged_for_return', 1)
                ->where('logbook_entries.status', '!=', 'Returned');
        }

        return Inertia::render('logbooks/index', [
            'logbooks' => $query->paginate(15)->withQueryString(),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'flagged' => $needsReturn,
                'period' => $period,
                'sort' => $sort ?: null,
                'dir' => $request->string('dir')->toString() ?: null,
            ],
            'period' => $period,
            'counts' => $counts,
            'stats' => $counts,
            'canManageAll' => $user->isAdmin(),
            'canEncode' => $user->isAdmin() || $user->isEncoder(),
            'canReceive' => $user->isAdmin() || $user->isReceiver() || $user->isEncoder(),
        ]);
    }

    public function verify(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || $user->isReceiver() || $user->isEncoder(), 403);

        $query = Logbook::query()
            ->where('status', 'Pending')
            ->whereNull('received_by')
            ->latest('submitted_at')
            ->latest('id');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('student_id', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('subject_code', 'like', "%{$search}%")
                    ->orWhere('reference_no', 'like', "%{$search}%");
            });
        }

        return Inertia::render('logbooks/verify', [
            'entries' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
            'canReceive' => true,
        ]);
    }

    public function encodeQueue(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || $user->isEncoder(), 403);

        $query = Logbook::query()
            ->where('status', 'Accepted')
            ->where('flagged_for_return', 0)
            ->oldest('received_at')
            ->oldest('id');

        if (! $user->isAdmin()) {
            $query->where(function ($q) use ($user) {
                $q->where('received_by', $user->username)
                    ->orWhereNull('encoded_by');
            });
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('student_id', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('subject_code', 'like', "%{$search}%")
                    ->orWhere('reference_no', 'like', "%{$search}%");
            });
        }

        return Inertia::render('logbooks/encode', [
            'entries' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
            'canEncode' => true,
        ]);
    }

    public function create(Request $request): Response
    {
        $user = $request->user();

        return Inertia::render('logbooks/create', [
            'defaultUploadedBy' => $user->username,
            'defaultReceivedBy' => $user->username,
            'canManageAll' => $user->isAdmin(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $user = $request->user();
        $validated = $request->validate($this->rules());
        $now = now();

        $validated['uploaded_by'] = $user->isAdmin()
            ? (($validated['uploaded_by'] ?? null) ?: $user->username)
            : $user->username;
        $validated['received_by'] = $user->isAdmin()
            ? (($validated['received_by'] ?? null) ?: $user->username)
            : $user->username;
        $validated['received_by_id'] = $this->userIdByUsername($validated['received_by']);
        $validated['submitted_at'] = ($validated['submitted_at'] ?? null) ?: $now;
        $validated['received_at'] = ($validated['received_at'] ?? null) ?: $now;
        $validated['updated_by'] = $user->username;
        $validated['flagged_for_return'] = $request->boolean('flagged_for_return') ? 1 : 0;
        $validated['log_date'] = ($validated['log_date'] ?? null) ?: $now->toDateString();
        $validated['log_timestamp'] = ($validated['log_timestamp'] ?? null) ?: $now->format('h:i A');
        $validated['status'] = ($validated['status'] ?? null) ?: 'Accepted';
        if ($validated['status'] === 'Received') {
            $validated['status'] = 'Accepted';
        }
        if (trim($validated['file_name'] ?? '') === '') {
            $validated['file_name'] = trim($validated['subject_code']).' - '.trim($validated['doc_type']);
        }
        $this->applyGradeSplit($validated);
        if ($validated['status'] === 'Returned') {
            $validated['returned_by'] = $user->username;
            $validated['returned_by_id'] = $user->id;
            $validated['returned_at'] = $now;
        } else {
            $validated['returned_by'] = null;
            $validated['returned_by_id'] = null;
            $validated['returned_at'] = null;
        }

        $entry = Logbook::create($validated);
        $this->recordEvent($entry, null, $entry->status, $user, 'Entry logged by staff');

        return to_route('logbooks.index')->with('toast', [
            'type' => 'success',
            'message' => 'Document received and logged.',
        ]);
    }

    public function edit(Request $request, Logbook $logbook): Response
    {
        $this->authorizeAccess($request, $logbook);

        return Inertia::render('logbooks/edit', [
            'logbook' => $logbook,
            'canManageAll' => $request->user()->isAdmin(),
        ]);
    }

    public function update(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $user = $request->user();

        $validated = $request->validate($this->rules($logbook->id));
        $validated['uploaded_by'] = $user->isAdmin()
            ? (($validated['uploaded_by'] ?? null) ?: $logbook->uploaded_by)
            : $logbook->uploaded_by;
        $validated['received_by'] = $user->isAdmin()
            ? (($validated['received_by'] ?? null) ?: $logbook->received_by)
            : ($logbook->received_by ?: $user->username);
        $validated['received_by_id'] = $this->userIdByUsername($validated['received_by']) ?? $logbook->received_by_id;
        $validated['updated_by'] = $user->username;
        $validated['flagged_for_return'] = $request->boolean('flagged_for_return') ? 1 : 0;
        if (trim($validated['file_name'] ?? '') === '') {
            $validated['file_name'] = $logbook->file_name ?: (trim($validated['subject_code']).' - '.trim($validated['doc_type']));
        }
        $this->applyGradeSplit($validated);

        $submittedStatus = $validated['status'] ?? $logbook->status;
        if ($submittedStatus === 'Received') {
            $submittedStatus = 'Accepted';
        }

        if ($submittedStatus === 'Returned') {
            $validated['status'] = 'Returned';
            $validated['returned_by'] = $logbook->returned_by ?: $user->username;
            $validated['returned_by_id'] = $logbook->returned_by_id ?: $user->id;
            $validated['returned_at'] = $logbook->returned_at ?: now();
        } else {
            $validated['returned_by'] = null;
            $validated['returned_by_id'] = null;
            $validated['returned_at'] = null;
            if ($logbook->encoded_at || $submittedStatus === 'Encoded') {
                $validated['status'] = 'Encoded';
            } else {
                $validated['status'] = $submittedStatus;
            }
        }

        $fromStatus = $logbook->status;
        $logbook->update($validated);

        if ($fromStatus !== $logbook->status) {
            $this->recordEvent($logbook, $fromStatus, $logbook->status, $user, 'Status updated by staff');
        }

        return to_route('logbooks.index')->with('toast', [
            'type' => 'success',
            'message' => 'Logbook entry updated.',
        ]);
    }

    public function destroy(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $logbook->delete();

        return to_route('logbooks.index')->with('toast', [
            'type' => 'success',
            'message' => 'Logbook entry deleted.',
        ]);
    }

    public function receive(Request $request, Logbook $logbook): RedirectResponse
    {
        $user = $request->user();
        abort_unless($request->user()->can('accept', Logbook::class), 403);

        try {
            app(AcceptEntry::class)($logbook, $user);
        } catch (ValidationException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $this->firstError($e),
            ]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document verified and accepted.',
        ]);
    }

    public function encode(Request $request, Logbook $logbook): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->can('encode', Logbook::class), 403);

        try {
            app(EncodeEntry::class)($logbook, $user);
        } catch (ValidationException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $this->firstError($e),
            ]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document marked as encoded.',
        ]);
    }

    public function markReturned(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $user = $request->user();

        $validated = $request->validate([
            'return_reason' => ['required', 'string', 'max:255'],
            'returned_to' => ['required', 'string', 'max:255'],
        ]);

        try {
            app(ReturnEntry::class)($logbook, $user, $validated['return_reason'], $validated['returned_to']);
        } catch (ValidationException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $this->firstError($e),
            ]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document marked as returned.',
        ]);
    }

    public function flagForReturn(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $user = $request->user();

        try {
            app(FlagEntryForReturn::class)($logbook, $user, $request->string('return_reason')->toString() ?: null);
        } catch (ValidationException $e) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => $this->firstError($e),
            ]);
        }

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document flagged for return.',
        ]);
    }

    public function unflagForReturn(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $user = $request->user();

        $logbook->update([
            'flagged_for_return' => 0,
            'updated_by' => $user->username,
        ]);

        EntryEvent::create([
            'entry_id' => $logbook->id,
            'user_id' => $user->id,
            'from_status' => $logbook->status,
            'to_status' => $logbook->status,
            'note' => 'Return flag removed',
        ]);

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Return flag removed.',
        ]);
    }

    public function show(Request $request, Logbook $logbook): Response
    {
        $this->authorizeAccess($request, $logbook);
        $logbook->load(['events.user', 'receiver', 'encoder', 'returner']);

        return Inertia::render('logbooks/show', [
            'entry' => $logbook,
        ]);
    }

    public function returned(Request $request): Response
    {
        $user = $request->user();
        $query = Logbook::query()
            ->where('status', 'Returned')
            ->latest('returned_at')
            ->latest('id');

        if (! $user->isAdmin()) {
            $query->where(function ($q) use ($user) {
                $q->where('uploaded_by', $user->username)
                    ->orWhere('received_by', $user->username)
                    ->orWhere('returned_by', $user->username)
                    ->orWhere('encoded_by', $user->username);
            });
        }

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('student_id', 'like', "%{$search}%")
                    ->orWhere('full_name', 'like', "%{$search}%")
                    ->orWhere('sender_name', 'like', "%{$search}%")
                    ->orWhere('location', 'like', "%{$search}%")
                    ->orWhere('doc_type', 'like', "%{$search}%")
                    ->orWhere('reference_no', 'like', "%{$search}%")
                    ->orWhere('returned_to', 'like', "%{$search}%")
                    ->orWhere('return_reason', 'like', "%{$search}%");
            });
        }

        return Inertia::render('logbooks/returned', [
            'logbooks' => $query->paginate(15)->withQueryString(),
            'filters' => ['search' => $search],
            'canManageAll' => $user->isAdmin(),
        ]);
    }

    public function analytics(Request $request): Response
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || $user->isEncoder(), 403);

        $from = $request->date('from')?->toDateString();
        $to = $request->date('to')?->toDateString();

        $query = Logbook::query()->where('status', 'Encoded');
        if (! $user->isAdmin()) {
            $query->where('encoded_by', $user->username);
        }
        if ($from) {
            $query->whereDate('encoded_at', '>=', $from);
        }
        if ($to) {
            $query->whereDate('encoded_at', '<=', $to);
        }

        $summary = [
            'total_encoded' => (clone $query)->count(),
            'encoded_today' => (clone $query)->whereDate('encoded_at', now()->toDateString())->count(),
            'returned' => Logbook::query()
                ->when(! $user->isAdmin(), fn ($q) => $q->where('encoded_by', $user->username))
                ->where('status', 'Returned')->count(),
        ];

        $byEncoder = (clone $query)
            ->selectRaw("COALESCE(encoded_by, 'Unknown') as encoded_by, COUNT(*) as total")
            ->groupBy('encoded_by')
            ->orderByDesc('total')
            ->get();

        $byDate = (clone $query)
            ->selectRaw('DATE(encoded_at) as encoded_date, COUNT(*) as total')
            ->groupBy('encoded_date')
            ->orderByDesc('encoded_date')
            ->limit(30)
            ->get();

        $recent = (clone $query)
            ->latest('encoded_at')
            ->limit(50)
            ->get([
                'id', 'reference_no', 'batch_id', 'student_id', 'full_name', 'doc_type', 'subject_code', 'school_year',
                'sender_name', 'location', 'submitted_at', 'received_by', 'received_at',
                'encoded_by', 'encoded_at', 'status', 'file_name',
            ]);

        return Inertia::render('logbooks/analytics', [
            'filters' => ['from' => $from, 'to' => $to],
            'summary' => $summary,
            'byEncoder' => $byEncoder,
            'byDate' => $byDate,
            'recentEncoded' => $recent,
            'canManageAll' => $user->isAdmin(),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function rules(?int $ignoreId = null): array
    {
        return [
            'reference_no' => ['nullable', 'string', 'max:50', Rule::unique('logbook_entries', 'reference_no')->ignore($ignoreId)],
            'batch_id' => ['nullable', 'string', 'max:100'],
            'firebase_doc_id' => ['nullable', 'string', 'max:100', Rule::unique('logbook_entries', 'firebase_doc_id')->ignore($ignoreId)],
            'student_id' => [
                'required',
                'string',
                'max:100',
                Rule::unique('logbook_entries', 'student_id')
                    ->where(function ($query) {
                        $query->where('full_name', request()->input('full_name'))
                            ->where('subject_code', request()->input('subject_code'))
                            ->where('school_year', request()->input('school_year'))
                            ->where('doc_type', request()->input('doc_type'))
                            ->where('grade_info', request()->input('grade_info'));
                    })
                    ->ignore($ignoreId),
            ],
            'full_name' => ['required', 'string', 'max:255'],
            'program' => ['nullable', 'string', 'max:255'],
            'department' => ['nullable', 'string', 'max:255'],
            'email_address' => ['nullable', 'email', 'max:255'],
            'grade_info' => ['required', 'string', 'max:50'],
            'grade_from' => ['nullable', 'string', 'max:25'],
            'grade_to' => ['nullable', 'string', 'max:25'],
            'subject_code' => ['required', 'string', 'max:100'],
            'subject_title' => ['nullable', 'string', 'max:255'],
            'instructor' => ['nullable', 'string', 'max:255'],
            'school_year' => ['required', 'string', 'max:50'],
            'date_received' => ['required', 'string', 'max:50'],
            'sender_name' => ['required', 'string', 'max:255'],
            'submitted_by_contact' => ['nullable', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'submitted_at' => ['nullable', 'date'],
            'log_date' => ['nullable', 'date'],
            'log_timestamp' => ['nullable', 'string', 'max:100'],
            'doc_type' => ['required', 'string', 'max:50'],
            'file_link' => ['nullable', 'string'],
            'file_name' => ['nullable', 'string', 'max:255'],
            'uploaded_by' => ['nullable', 'string', 'max:255'],
            'received_by' => ['nullable', 'string', 'max:255'],
            'received_at' => ['nullable', 'date'],
            'encoded_by' => ['nullable', 'string', 'max:255'],
            'encoded_at' => ['nullable', 'date'],
            'flagged_for_return' => ['nullable', 'boolean'],
            'returned_by' => ['nullable', 'string', 'max:255'],
            'returned_at' => ['nullable', 'date'],
            'return_reason' => ['nullable', 'string', 'max:255'],
            'returned_to' => ['nullable', 'string', 'max:255'],
            'remarks' => ['nullable', 'string'],
            'updated_by' => ['nullable', 'string', 'max:255'],
            'batch_upload_id' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', 'string', 'max:20'],
        ];
    }

    /**
     * @param  array<string, mixed>  $validated
     */
    private function applyGradeSplit(array &$validated): void
    {
        if (($validated['doc_type'] ?? null) === 'Correction') {
            if (trim($validated['grade_from'] ?? '') === '' && trim($validated['grade_to'] ?? '') === ''
                && str_contains((string) ($validated['grade_info'] ?? ''), ' to ')) {
                [$from, $to] = array_pad(explode(' to ', (string) $validated['grade_info'], 2), 2, '');
                $validated['grade_from'] = trim($from);
                $validated['grade_to'] = trim($to);
            } elseif (trim($validated['grade_from'] ?? '') !== '' || trim($validated['grade_to'] ?? '') !== '') {
                $validated['grade_info'] = trim($validated['grade_from'] ?? 'Blank').' to '.trim($validated['grade_to'] ?? '');
            }
        }
    }

    private function recordEvent(Logbook $entry, ?string $from, string $to, User $actor, string $note): void
    {
        EntryEvent::create([
            'entry_id' => $entry->id,
            'user_id' => $actor->id,
            'from_status' => $from,
            'to_status' => $to,
            'note' => $note,
        ]);
    }

    private function userIdByUsername(?string $username): ?int
    {
        if (! $username) {
            return null;
        }

        return User::query()->where('username', $username)->value('id');
    }

    private function firstError(ValidationException $e): string
    {
        return $e->validator->errors()->first() ?: 'That action is not available for this entry.';
    }

    private function authorizeAccess(Request $request, Logbook $logbook): void
    {
        abort_unless($request->user()->can('update', $logbook), 403);
    }

    /**
     * @return Builder<Logbook>
     */
    private function scopedQuery(User $user): Builder
    {
        $query = Logbook::query();

        if (! $user->isAdmin()) {
            $query->where(function ($q) use ($user) {
                $q->where('uploaded_by', $user->username)
                    ->orWhere('received_by', $user->username)
                    ->orWhere('encoded_by', $user->username)
                    ->orWhere('returned_by', $user->username)
                    ->orWhere(function ($pending) {
                        $pending->where('status', 'Pending')->whereNull('received_by');
                    });
            });
        }

        return $query;
    }
}
