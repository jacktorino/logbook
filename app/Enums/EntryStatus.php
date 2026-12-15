<?php

namespace App\Enums;

enum EntryStatus: string
{
    case Pending = 'Pending';
    case Accepted = 'Accepted';
    case Encoded = 'Encoded';
    case Returned = 'Returned';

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
