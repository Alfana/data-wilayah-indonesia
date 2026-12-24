<?php

declare(strict_types=1);

namespace Alfana\Wilayah\Facades;

use Illuminate\Support\Facades\Facade;

/**
 * @method static array provinces()
 * @method static array regencies(?string $provinceId = null)
 * @method static array districts(?string $regencyId = null)
 * @method static array villages(?string $districtId = null)
 * @method static array islands(?string $provinceId = null, ?string $regencyId = null)
 * @method static array|null find(string $id)
 * @method static string|null postalCode(string $villageId)
 * @method static array search(string $query, array $levels = ['province', 'regency', 'district'], int $limit = 20)
 * @method static array|null changes(?string $oldCode = null)
 * @method static array meta()
 *
 * @see \Alfana\Wilayah\Wilayah
 */
final class Wilayah extends Facade
{
    protected static function getFacadeAccessor(): string
    {
        return 'wilayah-indonesia';
    }
}
