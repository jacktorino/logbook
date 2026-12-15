<?php

namespace App\Http\Controllers;

use App\Models\Logbook;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();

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

        $stats = [
            'total' => (clone $baseQuery)->count(),
            'pending' => (clone $baseQuery)->where('status', 'Pending')->count(),
            'flagged' => (clone $baseQuery)->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count(),
            'today' => (clone $baseQuery)->whereDate('log_date', now()->toDateString())->count(),
            'received' => (clone $baseQuery)->where('status', 'Received')->count(),
            'encoded' => (clone $baseQuery)->where('status', 'Encoded')->count(),
            'returned' => (clone $baseQuery)->where('status', 'Returned')->count(),
        ];

        $recent = (clone $baseQuery)
            ->latest('log_date')
            ->latest('id')
            ->limit(10)
            ->get([
                'id',
                'student_id',
                'full_name',
                'subject_code',
                'doc_type',
                'grade_info',
                'school_year',
                'status',
                'flagged_for_return',
                'log_date',
                'uploaded_by',
                'received_by',
                'encoded_by',
                'encoded_at',
                'file_name',
            ]);

        $adminStats = null;
        if ($user->isAdmin()) {
            $adminStats = [
                'users' => User::query()->count(),
                'admins' => User::query()->where('role', 'admin')->count(),
                'receivers' => User::query()->where('role', 'receiver')->count(),
                'encoders' => User::query()->where('role', 'encoder')->count(),
                'uploaded_by_breakdown' => Logbook::query()
                    ->selectRaw('uploaded_by, COUNT(*) as total')
                    ->groupBy('uploaded_by')
                    ->orderByDesc('total')
                    ->limit(5)
                    ->get(),
            ];
        }

        return Inertia::render('dashboard', [
            'stats' => $stats,
            'recentLogbooks' => $recent,
            'adminStats' => $adminStats,
            'role' => $user->role,
        ]);
    }
}
