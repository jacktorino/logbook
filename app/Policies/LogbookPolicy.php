<?php

namespace App\Policies;

use App\Models\Logbook;
use App\Models\User;

class LogbookPolicy
{
    public function before(User $user, string $ability): ?bool
    {
        return $user->isAdmin() ? true : null;
    }

    public function viewAny(User $user): bool
    {
        return true;
    }

    public function view(User $user, Logbook $entry): bool
    {
        return $this->isInvolved($user, $entry)
            || ($entry->status === 'Pending' && ! $entry->received_by);
    }

    public function create(User $user): bool
    {
        return true;
    }

    public function update(User $user, Logbook $entry): bool
    {
        return $this->view($user, $entry);
    }

    public function delete(User $user, Logbook $entry): bool
    {
        return $this->view($user, $entry);
    }

    public function accept(User $user): bool
    {
        return $user->isAdmin() || $user->isReceiver() || $user->isEncoder();
    }

    public function encode(User $user): bool
    {
        return $user->isAdmin() || $user->isEncoder();
    }

    public function flag(User $user): bool
    {
        return $user->isAdmin() || $user->isReceiver() || $user->isEncoder();
    }

    public function return(User $user): bool
    {
        return $user->isAdmin() || $user->isReceiver() || $user->isEncoder();
    }

    private function isInvolved(User $user, Logbook $entry): bool
    {
        return $entry->uploaded_by === $user->username
            || $entry->received_by === $user->username
            || $entry->encoded_by === $user->username
            || $entry->returned_by === $user->username;
    }
}
