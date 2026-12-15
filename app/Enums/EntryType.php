<?php

namespace App\Enums;

enum EntryType: string
{
    case Completion = 'Completion';
    case Correction = 'Correction';

    public function label(): string
    {
        return $this->value;
    }

    /**
     * @return list<string>
     */
    public static function values(): array
    {
        return array_column(self::cases(), 'value');
    }
}
