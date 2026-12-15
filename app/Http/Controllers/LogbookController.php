<?php

namespace App\Http\Controllers;

use App\Models\Logbook;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

class LogbookController extends Controller
{
    public function index(Request $request): Response
    {
        $user = $request->user();
        $period = $request->input('period') === 'today' ? 'today' : 'all';
        $today = now()->toDateString();

        $baseQuery = Logbook::query();
        if (! $user->isAdmin()) {
            $baseQuery->where(function ($q) use ($user) {
                $q->where('uploaded_by', $user->username)
                    ->orWhere('received_by', $user->username)
                    ->orWhere('encoded_by', $user->username)
                    ->orWhere(function ($pending) {
                        $pending->where('status', 'Pending')->whereNull('received_by');
                    });
            });
        }

        $inPeriod = fn (string $column) => function ($q) use ($period, $today, $column) {
            if ($period === 'today') {
                $q->whereDate($column, $today);
            }
        };

        $counts = [
            'all' => (clone $baseQuery)->count(),
            'pending' => (clone $baseQuery)->where('status', 'Pending')->when($period === 'today', $inPeriod('submitted_at'))->count(),
            'submitted' => (clone $baseQuery)->where('status', 'Pending')->when($period === 'today', $inPeriod('submitted_at'))->count(),
            'accepted' => (clone $baseQuery)->where('status', 'Received')->when($period === 'today', $inPeriod('received_at'))->count(),
            'encoded' => (clone $baseQuery)->where('status', 'Encoded')->when($period === 'today', $inPeriod('encoded_at'))->count(),
            'returned' => (clone $baseQuery)->where('status', 'Returned')->when($period === 'today', $inPeriod('returned_at'))->count(),
            'needs_return' => (clone $baseQuery)->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count(),
            'flagged' => (clone $baseQuery)->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count(),
        ];

        $query = (clone $baseQuery)
            ->leftJoin('users as receiver_users', 'receiver_users.username', '=', 'logbooks.received_by')
            ->select('logbooks.*', 'receiver_users.name as receiver_name')
            ->orderByDesc('logbooks.log_date')
            ->orderByDesc('logbooks.id');

        if ($search = $request->string('search')->toString()) {
            $query->where(function ($q) use ($search) {
                $q->where('logbooks.student_id', 'like', "%{$search}%")
                    ->orWhere('logbooks.full_name', 'like', "%{$search}%")
                    ->orWhere('logbooks.subject_code', 'like', "%{$search}%")
                    ->orWhere('logbooks.file_name', 'like', "%{$search}%")
                    ->orWhere('logbooks.doc_type', 'like', "%{$search}%")
                    ->orWhere('logbooks.sender_name', 'like', "%{$search}%")
                    ->orWhere('logbooks.location', 'like', "%{$search}%");
            });
        }

        $status = $request->string('status')->toString();
        if ($status === 'Accepted') {
            $status = 'Received';
        }
        if ($status) {
            $query->where('logbooks.status', $status);
        }

        $needsReturn = $request->boolean('flagged') || $request->boolean('needs_return');
        if ($needsReturn) {
            $query->where('logbooks.flagged_for_return', 1)
                ->where('logbooks.status', '!=', 'Returned');
        }

        return Inertia::render('logbooks/index', [
            'logbooks' => $query->paginate(15)->withQueryString(),
            'filters' => [
                'search' => $search,
                'status' => $status,
                'flagged' => $needsReturn,
                'period' => $period,
            ],
            'period' => $period,
            'counts' => $counts,
            'stats' => $counts,
            'canManageAll' => $user->isAdmin(),
            'canEncode' => $user->isAdmin() || $user->isEncoder(),
            'canReceive' => $user->isAdmin() || $user->isReceiver() || $user->isEncoder(),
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
        $validated['submitted_at'] = ($validated['submitted_at'] ?? null) ?: $now;
        $validated['received_at'] = ($validated['received_at'] ?? null) ?: $now;
        $validated['updated_by'] = $user->username;
        $validated['flagged_for_return'] = $request->boolean('flagged_for_return') ? 1 : 0;
        $validated['log_date'] = ($validated['log_date'] ?? null) ?: $now->toDateString();
        $validated['log_timestamp'] = ($validated['log_timestamp'] ?? null) ?: $now->format('h:i A');
        $validated['status'] = ($validated['status'] ?? null) ?: 'Received';
        if (trim($validated['file_name'] ?? '') === '') {
            $validated['file_name'] = trim($validated['subject_code']).' - '.trim($validated['doc_type']);
        }
        if ($validated['status'] === 'Returned') {
            $validated['returned_by'] = $user->username;
            $validated['returned_at'] = $now;
        } else {
            $validated['returned_by'] = null;
            $validated['returned_at'] = null;
        }

        Logbook::create($validated);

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
        $validated['updated_by'] = $user->username;
        $validated['flagged_for_return'] = $request->boolean('flagged_for_return') ? 1 : 0;
        if (trim($validated['file_name'] ?? '') === '') {
            $validated['file_name'] = $logbook->file_name ?: (trim($validated['subject_code']).' - '.trim($validated['doc_type']));
        }

        $submittedStatus = $validated['status'] ?? $logbook->status;
        if ($submittedStatus === 'Returned') {
            $validated['status'] = 'Returned';
            $validated['returned_by'] = $logbook->returned_by ?: $user->username;
            $validated['returned_at'] = $logbook->returned_at ?: now();
        } else {
            $validated['returned_by'] = null;
            $validated['returned_at'] = null;
            if ($logbook->encoded_at || $submittedStatus === 'Encoded') {
                $validated['status'] = 'Encoded';
            } else {
                $validated['status'] = $submittedStatus;
            }
        }

        $logbook->update($validated);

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
        abort_unless($user->isAdmin() || $user->isReceiver() || $user->isEncoder(), 403);

        if ($logbook->received_by) {
            return back()->with('toast', [
                'type' => 'warning',
                'message' => 'This document has already been received.',
            ]);
        }

        if ($logbook->flagged_for_return) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Returned documents cannot be received.',
            ]);
        }

        $now = now();
        $logbook->update([
            'received_by' => $user->username,
            'received_at' => $now,
            'date_received' => $now->toDateString(),
            'log_date' => $now->toDateString(),
            'log_timestamp' => $now->format('h:i A'),
            'submitted_at' => $logbook->submitted_at ?: $now,
            'status' => 'Received',
            'updated_by' => $user->username,
        ]);

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document received and logged.',
        ]);
    }

    public function encode(Request $request, Logbook $logbook): RedirectResponse
    {
        $user = $request->user();
        abort_unless($user->isAdmin() || $user->isEncoder(), 403);

        if ($logbook->flagged_for_return) {
            return back()->with('toast', [
                'type' => 'error',
                'message' => 'Returned documents cannot be encoded.',
            ]);
        }

        if (! $logbook->received_by) {
            return back()->with('toast', [
                'type' => 'warning',
                'message' => 'Receive this document before encoding it.',
            ]);
        }

        $logbook->update([
            'status' => 'Encoded',
            'encoded_by' => $user->username,
            'encoded_at' => now(),
            'updated_by' => $user->username,
        ]);

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document marked as encoded.',
        ]);
    }

    public function markReturned(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $user = $request->user();

        $logbook->update([
            'status' => 'Returned',
            'flagged_for_return' => 1,
            'returned_by' => $user->username,
            'returned_at' => now(),
            'updated_by' => $user->username,
        ]);

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Document marked as returned.',
        ]);
    }

    public function flagForReturn(Request $request, Logbook $logbook): RedirectResponse
    {
        $this->authorizeAccess($request, $logbook);
        $user = $request->user();

        if ($logbook->status === 'Returned') {
            return back()->with('toast', [
                'type' => 'warning',
                'message' => 'This document has already been returned.',
            ]);
        }

        $logbook->update([
            'flagged_for_return' => 1,
            'updated_by' => $user->username,
        ]);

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

        return back()->with('toast', [
            'type' => 'success',
            'message' => 'Return flag removed.',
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
                    ->orWhere('doc_type', 'like', "%{$search}%");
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
                'id', 'student_id', 'full_name', 'doc_type', 'subject_code', 'school_year',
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
            'firebase_doc_id' => ['nullable', 'string', 'max:100', Rule::unique('logbooks', 'firebase_doc_id')->ignore($ignoreId)],
            'student_id' => [
                'required',
                'string',
                'max:100',
                Rule::unique('logbooks', 'student_id')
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
            'email_address' => ['nullable', 'email', 'max:255'],
            'grade_info' => ['required', 'string', 'max:50'],
            'subject_code' => ['required', 'string', 'max:100'],
            'school_year' => ['required', 'string', 'max:50'],
            'date_received' => ['required', 'string', 'max:50'],
            'sender_name' => ['required', 'string', 'max:255'],
            'location' => ['nullable', 'string', 'max:255'],
            'submitted_at' => ['nullable', 'date'],
            'log_date' => ['nullable', 'date'],
            'log_timestamp' => ['nullable', 'string', 'max:100'],
            'doc_type' => ['required', 'string', 'max:50'],
            'file_link' => ['nullable', 'string'],
            // Submissions contain document details only (no file upload), so a file name is generated when not provided.
            'file_name' => ['nullable', 'string', 'max:255'],
            'uploaded_by' => ['nullable', 'string', 'max:255'],
            'received_by' => ['nullable', 'string', 'max:255'],
            'received_at' => ['nullable', 'date'],
            'encoded_by' => ['nullable', 'string', 'max:255'],
            'encoded_at' => ['nullable', 'date'],
            'flagged_for_return' => ['nullable', 'boolean'],
            'returned_by' => ['nullable', 'string', 'max:255'],
            'returned_at' => ['nullable', 'date'],
            'remarks' => ['nullable', 'string'],
            'updated_by' => ['nullable', 'string', 'max:255'],
            'batch_upload_id' => ['nullable', 'string', 'max:50'],
            'status' => ['nullable', 'string', 'max:20'],
        ];
    }

    private function authorizeAccess(Request $request, Logbook $logbook): void
    {
        $user = $request->user();
        if (! $user->isAdmin()
            && $logbook->uploaded_by !== $user->username
            && $logbook->received_by !== $user->username
            && $logbook->encoded_by !== $user->username
            && ! ($logbook->status === 'Pending' && ! $logbook->received_by)) {
            abort(403);
        }
    }
}
