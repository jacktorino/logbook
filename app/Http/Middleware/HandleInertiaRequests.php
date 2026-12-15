<?php

namespace App\Http\Middleware;

use App\Models\Logbook;
use App\Models\User;
use Illuminate\Http\Request;
use Inertia\Middleware;

class HandleInertiaRequests extends Middleware
{
    protected $rootView = 'app';

    public function version(Request $request): ?string
    {
        return parent::version($request);
    }

    /**
     * @return array<string, mixed>
     */
    public function share(Request $request): array
    {
        $user = $request->user();

        return [
            ...parent::share($request),
            'name' => config('app.name'),
            'auth' => [
                'user' => $user,
            ],
            'flash' => [
                'success' => fn () => $request->session()->get('success'),
                'error' => fn () => $request->session()->get('error'),
                'toast' => fn () => $request->session()->get('toast'),
                'references' => fn () => $request->session()->get('references'),
            ],
            'sidebarOpen' => ! $request->hasCookie('sidebar_state') || $request->cookie('sidebar_state') === 'true',
            'navCounts' => [
                'pending' => fn () => $user
                    ? Logbook::query()->where('status', 'Pending')->whereNull('received_by')->count()
                    : 0,
                'accepted' => fn () => $user
                    ? Logbook::query()->where('status', 'Accepted')->count()
                    : 0,
                'needs_return' => fn () => $user
                    ? Logbook::query()->where('flagged_for_return', 1)->where('status', '!=', 'Returned')->count()
                    : 0,
            ],
            'staff' => fn () => User::query()
                ->orderBy('name')
                ->limit(6)
                ->get(['id', 'username', 'name', 'role']),
        ];
    }
}
