<?php

namespace App\Concerns;

use App\Models\User;
use Illuminate\Contracts\Validation\ValidationRule;
use Illuminate\Validation\Rule;

trait ProfileValidationRules
{
    /**
     * @return array<string, array<int, mixed>>
     */
    protected function profileRules(?int $userId = null): array
    {
        return [
            'username' => [
                // Registration requires a username; on profile update it may be omitted to keep the current one.
                ...($userId === null ? ['required'] : ['sometimes', 'required']),
                'string',
                'max:255',
                'alpha_dash',
                $userId === null
                    ? Rule::unique(User::class, 'username')
                    : Rule::unique(User::class, 'username')->ignore($userId),
            ],
            'name' => ['nullable', 'string', 'max:255'],
            'email' => [
                'nullable',
                'string',
                'email',
                'max:255',
                $userId === null
                    ? Rule::unique(User::class, 'email')
                    : Rule::unique(User::class, 'email')->ignore($userId),
            ],
        ];
    }
}
