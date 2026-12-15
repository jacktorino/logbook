<?php

namespace App\Http\Controllers;

use App\Models\Logbook;
use App\Models\User;
use Carbon\Carbon;
use Carbon\CarbonInterface;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class DashboardController extends Controller
{
    public function __invoke(Request $request): Response
    {
        $user = $request->user();
        $baseQuery = $this->scopedQuery($user);
        $now = now();

        $countByStatus = fn (string $status) => (clone $baseQuery)->where('status', $status)->count();

        $pending = $countByStatus('Pending');
        $accepted = $countByStatus('Accepted');
        $encoded = $countByStatus('Encoded');
        $returned = $countByStatus('Returned');
        $total = (clone $baseQuery)->count();

        $monthStart = $now->copy()->startOfMonth();
        $prevMonthStart = $now->copy()->subMonthNoOverflow()->startOfMonth();
        $prevMonthEnd = $monthStart->copy()->subDay()->endOfDay();

        $cohort = function (CarbonInterface $from, CarbonInterface $to) use ($baseQuery) {
            $q = fn () => (clone $baseQuery)->whereBetween('submitted_at', [$from, $to]);

            return [
                'total' => $q()->count(),
                'pending' => $q()->where('status', 'Pending')->count(),
                'accepted' => $q()->where('status', 'Accepted')->count(),
                'encoded' => $q()->where('status', 'Encoded')->count(),
                'returned' => $q()->where('status', 'Returned')->count(),
            ];
        };

        $current = $cohort($monthStart, $now->copy()->endOfDay());
        $previous = $cohort($prevMonthStart, $prevMonthEnd);

        $delta = function (int $currentValue, int $previousValue): float {
            if ($previousValue === 0) {
                return $currentValue > 0 ? 100.0 : 0.0;
            }

            return round(($currentValue - $previousValue) / $previousValue * 100, 1);
        };

        $returnRateCurrent = $current['total'] > 0 ? $current['returned'] / $current['total'] * 100 : 0;
        $returnRatePrevious = $previous['total'] > 0 ? $previous['returned'] / $previous['total'] * 100 : 0;

        $stats = [
            'total' => $total,
            'pending' => $pending,
            'accepted' => $accepted,
            'received' => $accepted,
            'encoded' => $encoded,
            'returned' => $returned,
            'flagged' => $countByStatus('Pending') >= 0
                ? (clone $baseQuery)->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count()
                : 0,
            'today' => (clone $baseQuery)->whereDate('log_date', $now->toDateString())->count(),
            'return_rate' => $total > 0 ? round($returned / $total * 100, 1) : 0.0,
            'encoded_pct' => ($accepted + $encoded + $returned) > 0
                ? (int) round($encoded / ($accepted + $encoded + $returned) * 100)
                : 0,
            'deltas' => [
                'pending' => $delta($current['pending'], $previous['pending']),
                'accepted' => $delta($current['accepted'], $previous['accepted']),
                'encoded' => $delta($current['encoded'], $previous['encoded']),
                'returned' => round($returnRateCurrent - $returnRatePrevious, 1),
            ],
        ];

        // Processing score: share of the last 30 days' submissions that are no longer pending.
        $scoreFor = function (CarbonInterface $from, CarbonInterface $to) use ($baseQuery): int {
            $totalInRange = (clone $baseQuery)->whereBetween('submitted_at', [$from, $to])->count();
            if ($totalInRange === 0) {
                return 0;
            }
            $processed = (clone $baseQuery)->whereBetween('submitted_at', [$from, $to])->where('status', '!=', 'Pending')->count();

            return (int) round($processed / $totalInRange * 100);
        };

        $score = $scoreFor($now->copy()->subDays(29)->startOfDay(), $now->copy()->endOfDay());
        $previousScore = $scoreFor($now->copy()->subDays(59)->startOfDay(), $now->copy()->subDays(30)->endOfDay());

        $monthlySeries = [];
        foreach ([$now->year - 1, $now->year] as $year) {
            $months = [];
            for ($month = 1; $month <= 12; $month++) {
                $months[] = [
                    'month' => Carbon::create($year, $month, 1)->format('M'),
                    'received' => (clone $baseQuery)->whereYear('submitted_at', $year)->whereMonth('submitted_at', $month)->count(),
                    'encoded' => (clone $baseQuery)->whereYear('encoded_at', $year)->whereMonth('encoded_at', $month)->count(),
                ];
            }
            $monthlySeries[(string) $year] = $months;
        }

        // Heatmap: weekday (Mon-Sun) x time bucket, based on submitted_at.
        $buckets = [[0, 8, '12 AM – 8 AM'], [8, 12, '8 AM – 12 PM'], [12, 16, '12 PM – 4 PM'], [16, 20, '4 PM – 8 PM'], [20, 24, '8 PM – 12 AM']];
        $heatmap = array_fill(0, count($buckets), array_fill(0, 7, 0));
        (clone $baseQuery)->whereNotNull('submitted_at')->get(['submitted_at'])->each(function ($entry) use (&$heatmap, $buckets) {
            $date = Carbon::parse($entry->submitted_at);
            $column = ((int) $date->format('N')) - 1;
            foreach ($buckets as $row => [$fromHour, $toHour]) {
                if ((int) $date->format('G') >= $fromHour && (int) $date->format('G') < $toHour) {
                    $heatmap[$row][$column]++;
                    break;
                }
            }
        });

        $sparklines = [
            'accepted' => collect(range(5, 0))->map(fn ($i) => (clone $baseQuery)
                ->whereYear('received_at', $now->copy()->subMonths($i)->year)
                ->whereMonth('received_at', $now->copy()->subMonths($i)->month)
                ->count())->values()->all(),
            'pending' => collect(range(4, 0))->map(fn ($i) => (clone $baseQuery)
                ->whereDate('submitted_at', $now->copy()->subDays($i)->toDateString())
                ->where('status', 'Pending')
                ->count())->values()->all(),
            'returned' => collect(range(11, 0))->map(fn ($i) => (clone $baseQuery)
                ->whereYear('returned_at', $now->copy()->subMonths($i)->year)
                ->whereMonth('returned_at', $now->copy()->subMonths($i)->month)
                ->count())->values()->all(),
        ];

        $donut = [
            'completion' => (clone $baseQuery)->where('doc_type', 'Completion')->count(),
            'correction' => (clone $baseQuery)->where('doc_type', 'Correction')->count(),
        ];

        $recent = (clone $baseQuery)
            ->latest('submitted_at')
            ->latest('id')
            ->limit(10)
            ->get([
                'id', 'reference_no', 'batch_id', 'student_id', 'full_name', 'program',
                'subject_code', 'subject_title', 'doc_type', 'grade_info', 'grade_from', 'grade_to',
                'school_year', 'status', 'flagged_for_return', 'submitted_at', 'log_date',
                'uploaded_by', 'received_by', 'received_at', 'encoded_by', 'encoded_at',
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
            'score' => $score,
            'scoreDelta' => $score - $previousScore,
            'monthlySeries' => $monthlySeries,
            'heatmap' => $heatmap,
            'heatmapBuckets' => array_column($buckets, 2),
            'sparklines' => $sparklines,
            'donut' => $donut,
            'pendingOver24h' => (clone $baseQuery)
                ->where('status', 'Pending')
                ->where('submitted_at', '<', $now->copy()->subDay())
                ->count(),
            'recentLogbooks' => $recent,
            'adminStats' => $adminStats,
            'role' => $user->role,
        ]);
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
