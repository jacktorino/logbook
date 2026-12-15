<?php

use App\Http\Controllers\DashboardController;
use App\Http\Controllers\GuestSubmissionController;
use App\Http\Controllers\LogbookController;
use Illuminate\Support\Facades\Route;

Route::inertia('/', 'welcome')->name('home');
Route::get('submit', [GuestSubmissionController::class, 'create'])->name('guest.submit');
Route::post('submit', [GuestSubmissionController::class, 'store'])->name('guest.submit.store');

Route::middleware(['auth'])->group(function () {
    Route::get('dashboard', DashboardController::class)->name('dashboard');

    // Define static/action routes before the resource route to avoid "{logbook}" capturing them.
    Route::get('logbooks/reports/returned', [LogbookController::class, 'returned'])->name('logbooks.returned');
    Route::get('logbooks/reports/analytics', [LogbookController::class, 'analytics'])->name('logbooks.analytics');
    Route::patch('logbooks/{logbook}/receive', [LogbookController::class, 'receive'])->name('logbooks.receive');
    Route::patch('logbooks/{logbook}/encode', [LogbookController::class, 'encode'])->name('logbooks.encode');
    Route::patch('logbooks/{logbook}/return', [LogbookController::class, 'markReturned'])->name('logbooks.return');
    Route::patch('logbooks/{logbook}/flag', [LogbookController::class, 'flagForReturn'])->name('logbooks.flag');
    Route::patch('logbooks/{logbook}/unflag', [LogbookController::class, 'unflagForReturn'])->name('logbooks.unflag');

    Route::resource('logbooks', LogbookController::class)->except(['show']);
});

require __DIR__.'/settings.php';
