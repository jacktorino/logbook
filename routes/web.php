<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GuestSubmissionController;
use App\Http\Controllers\LogbookController;
use App\Http\Controllers\UserController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::get('submit', [GuestSubmissionController::class, 'create'])->name('guest.submit');
Route::post('submit', [GuestSubmissionController::class, 'store'])->name('guest.submit.store');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Spec pages
    Route::get('logbook', [LogbookController::class, 'index'])->name('logbook.index');
    Route::get('verify', [LogbookController::class, 'verify'])->name('verify.index');
    Route::get('encode', [LogbookController::class, 'encodeQueue'])->name('encode.index');
    Route::get('returned', [LogbookController::class, 'returned'])->name('returned.index');
    Route::get('analytics', [LogbookController::class, 'analytics'])->middleware('role:admin,encoder')->name('analytics.index');

    // Legacy report routes kept for links/bookmarks
    Route::get('logbooks/reports/returned', [LogbookController::class, 'returned'])->name('logbooks.returned');
    Route::get('logbooks/reports/analytics', [LogbookController::class, 'analytics'])->name('logbooks.analytics');

    // Transitions
    Route::patch('logbooks/{logbook}/receive', [LogbookController::class, 'receive'])->name('logbooks.receive');
    Route::patch('logbooks/{logbook}/encode', [LogbookController::class, 'encode'])->name('logbooks.encode');
    Route::patch('logbooks/{logbook}/return', [LogbookController::class, 'markReturned'])->name('logbooks.return');
    Route::patch('logbooks/{logbook}/flag', [LogbookController::class, 'flagForReturn'])->name('logbooks.flag');
    Route::patch('logbooks/{logbook}/unflag', [LogbookController::class, 'unflagForReturn'])->name('logbooks.unflag');

    // Staff management (admin only)
    Route::middleware('role:admin')->group(function () {
        Route::resource('users', UserController::class)->only(['index', 'store', 'update', 'destroy'])->names([
            'index' => 'users.index',
            'store' => 'users.store',
            'update' => 'users.update',
            'destroy' => 'users.destroy',
        ]);
    });

    Route::resource('logbooks', LogbookController::class);
});

require __DIR__.'/settings.php';
