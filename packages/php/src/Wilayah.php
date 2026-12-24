<?php

declare(strict_types=1);

namespace Alfana\Wilayah;

use InvalidArgumentException;
use RuntimeException;

/**
 * Data wilayah Indonesia, dibaca langsung dari berkas yang ikut dalam paket.
 *
 * Tidak ada panggilan jaringan dan tidak ada basis data yang diperlukan.
 * Setiap berkas dibaca sekali lalu disimpan di memori, jadi memanggil
 * provinces() berkali-kali tidak membaca ulang dari cakram.
 */
final class Wilayah
{
    /** @var array<string, array<int, array<string, mixed>>> */
    private static array $cache = [];

    private static ?string $dataPath = null;

    /** Mengubah letak folder data. Berguna untuk pengujian. */
    public static function setDataPath(string $path): void
    {
        self::$dataPath = rtrim($path, DIRECTORY_SEPARATOR);
        self::$cache = [];
    }

    public static function dataPath(): string
    {
        return self::$dataPath ?? dirname(__DIR__) . DIRECTORY_SEPARATOR . 'data';
    }

    /**
     * @return array<int, array<string, mixed>>
     */
    private static function load(string $name): array
    {
        if (isset(self::$cache[$name])) {
            return self::$cache[$name];
        }

        // Nama berkas hanya boleh berasal dari daftar tetap di kelas ini,
        // tetapi pemeriksaan ini tetap dipasang agar tidak ada jalan keluar
        // dari folder data bila kelas ini kelak dipakai dari tempat lain.
        if (preg_match('/^[a-z_]+$/', $name) !== 1) {
            throw new InvalidArgumentException("Nama berkas data tidak sah: {$name}");
        }

        $file = self::dataPath() . DIRECTORY_SEPARATOR . $name . '.json';
        if (! is_file($file)) {
            throw new RuntimeException("Berkas data tidak ditemukan: {$file}");
        }

        $decoded = json_decode((string) file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
        if (! is_array($decoded)) {
            throw new RuntimeException("Isi {$file} bukan larik.");
        }

        return self::$cache[$name] = $decoded;
    }

    /**
     * @param array<int, array<string, mixed>> $rows
     * @return array<int, array<string, mixed>>
     */
    private static function whereEquals(array $rows, string $column, string $value): array
    {
        return array_values(array_filter(
            $rows,
            static fn (array $row): bool => ($row[$column] ?? null) === $value
        ));
    }

    /** Seluruh 38 provinsi. */
    public static function provinces(): array
    {
        return self::load('provinces');
    }

    /** Kabupaten dan kota. Tanpa argumen, seluruh Indonesia. */
    public static function regencies(?string $provinceId = null): array
    {
        $rows = self::load('regencies');

        return $provinceId === null ? $rows : self::whereEquals($rows, 'province_id', $provinceId);
    }

    /** Kecamatan. Tanpa argumen, seluruh Indonesia. */
    public static function districts(?string $regencyId = null): array
    {
        $rows = self::load('districts');

        return $regencyId === null ? $rows : self::whereEquals($rows, 'regency_id', $regencyId);
    }

    /**
     * Desa dan kelurahan.
     *
     * Berkasnya besar. Isi argumen kecamatan kecuali Anda memang memerlukan
     * seluruh 83.762 baris sekaligus.
     */
    public static function villages(?string $districtId = null): array
    {
        $rows = self::load('villages');

        return $districtId === null ? $rows : self::whereEquals($rows, 'district_id', $districtId);
    }

    /** Pulau, boleh disaring per provinsi atau per kabupaten/kota. */
    public static function islands(?string $provinceId = null, ?string $regencyId = null): array
    {
        $rows = self::load('islands');

        if ($provinceId !== null) {
            $rows = self::whereEquals($rows, 'province_id', $provinceId);
        }

        if ($regencyId !== null) {
            $rows = self::whereEquals($rows, 'regency_id', $regencyId);
        }

        return array_values($rows);
    }

    /**
     * Mencari satu wilayah berdasarkan kode tanpa titik.
     *
     * Tingkatnya ditentukan oleh panjang kode: 2 provinsi, 4 kabupaten/kota,
     * 6 kecamatan, 9 pulau, 10 desa/kelurahan.
     */
    public static function find(string $id): ?array
    {
        $source = match (strlen($id)) {
            2 => 'provinces',
            4 => 'regencies',
            6 => 'districts',
            9 => 'islands',
            10 => 'villages',
            default => null,
        };

        if ($source === null) {
            return null;
        }

        foreach (self::load($source) as $row) {
            if (($row['id'] ?? null) === $id) {
                return $row;
            }
        }

        return null;
    }

    /** Kode pos satu desa atau kelurahan, atau null bila tidak diketahui. */
    public static function postalCode(string $villageId): ?string
    {
        $village = self::find($villageId);

        return is_array($village) && isset($village['postal_code'])
            ? (string) $village['postal_code']
            : null;
    }

    /**
     * Mencari wilayah berdasarkan nama.
     *
     * @param array<int, string> $levels
     * @return array<int, array<string, mixed>>
     */
    public static function search(string $query, array $levels = ['province', 'regency', 'district'], int $limit = 20): array
    {
        $needle = mb_strtolower(trim(preg_replace('/\s+/u', ' ', $query) ?? ''));
        if ($needle === '') {
            return [];
        }

        $sources = [
            'province' => 'provinces',
            'regency' => 'regencies',
            'district' => 'districts',
            'village' => 'villages',
            'island' => 'islands',
        ];

        $found = [];
        foreach ($levels as $level) {
            if (! isset($sources[$level])) {
                continue;
            }

            foreach (self::load($sources[$level]) as $row) {
                $name = mb_strtolower((string) ($row['name'] ?? ''));
                if (! str_contains($name, $needle)) {
                    continue;
                }

                $found[] = [
                    // Cocok di awal nama dianggap lebih relevan.
                    'score' => str_starts_with($name, $needle) ? 0 : 1,
                    'row' => ['level' => $level] + $row,
                ];
            }
        }

        usort($found, static function (array $a, array $b): int {
            return $a['score'] <=> $b['score']
                ?: strcmp((string) $a['row']['name'], (string) $b['row']['name']);
        });

        return array_map(
            static fn (array $item): array => $item['row'],
            array_slice($found, 0, $limit)
        );
    }

    /**
     * Perubahan kode sejak Kepmendagri 2022.
     *
     * Tanpa argumen mengembalikan seluruh daftar. Dengan kode lama, baik
     * bertitik maupun tidak, mengembalikan satu baris atau null.
     */
    public static function changes(?string $oldCode = null): array|null
    {
        $rows = self::load('changes');
        if ($oldCode === null) {
            return $rows;
        }

        $plain = str_replace('.', '', $oldCode);
        foreach ($rows as $row) {
            $code = (string) ($row['old_code'] ?? '');
            if ($code === $oldCode || str_replace('.', '', $code) === $plain) {
                return $row;
            }
        }

        return null;
    }

    /** Versi data, dasar hukum, jumlah baris, dan daftar sumber. */
    public static function meta(): array
    {
        $file = self::dataPath() . DIRECTORY_SEPARATOR . 'meta.json';
        if (! is_file($file)) {
            throw new RuntimeException("Berkas data tidak ditemukan: {$file}");
        }

        return json_decode((string) file_get_contents($file), true, 512, JSON_THROW_ON_ERROR);
    }
}
