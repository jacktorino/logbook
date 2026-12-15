<?php

namespace App\Http\Controllers;

use App\Http\Requests\Users\StoreUserRequest;
use App\Http\Requests\Users\UpdateUserRequest;
use App\Models\User;
use Illuminate\Http\RedirectResponse;
use Illuminate\Support\Facades\Hash;
use Inertia\Inertia;
use Inertia\Response;

class UserController extends Controller
{
    public function index(): Response
    {
        $users = User::query()
            ->withCount('logbooks')
            ->orderBy('name')
            ->orderBy('username')
            ->get(['id', 'username', 'name', 'email', 'role', 'created_at']);

        return Inertia::render('users/index', [
            'users' => $users,
            'counts' => [
                'admins' => User::query()->where('role', 'admin')->count(),
                'receivers' => User::query()->where('role', 'receiver')->count(),
                'encoders' => User::query()->where('role', 'encoder')->count(),
                'total' => User::query()->count(),
            ],
        ]);
    }

    public function store(StoreUserRequest $request): RedirectResponse
    {
        $validated = $request->validated();
        $validated['password'] = Hash::make($validated['password']);

        User::create($validated);

        return to_route('users.index')->with('toast', [
            'type' => 'success',
            'message' => 'Staff account created.',
        ]);
    }

    public function update(UpdateUserRequest $request, User $user): RedirectResponse
    {
        $validated = $request->validated();

        if (blank($validated['password'] ?? null)) {
            unset($validated['password']);
        } else {
            $validated['password'] = Hash::make($validated['password']);
        }

        $user->update($validated);

        return to_route('users.index')->with('toast', [
            'type' => 'success',
            'message' => 'Staff account updated.',
        ]);
    }

    public function destroy(User $user): RedirectResponse
    {
        abort_unless(auth()->id() !== $user->id, 403, 'You cannot delete your own account.');

        $user->delete();

        return to_route('users.index')->with('toast', [
            'type' => 'success',
            'message' => 'Staff account deleted.',
        ]);
    }
}
