<?php

/**
 * PHP 8+ — tanpa dependensi.
 * Jalankan: php examples/php.php
 */

const BASE = 'https://alfana.github.io/data-wilayah-indonesia/';

function wilayah(string $path): array
{
    $json = @file_get_contents(BASE . $path);
    if ($json === false) {
        throw new RuntimeException("Gagal mengambil {$path}");
    }

    return json_decode($json, true, 512, JSON_THROW_ON_ERROR);
}

$provinsi = wilayah('api/provinces.json');
echo count($provinsi) . " provinsi\n";

$jabar = current(array_filter($provinsi, fn ($p) => $p['name'] === 'Jawa Barat'));
$kota = wilayah("api/regencies/{$jabar['id']}.json");
echo "{$jabar['name']}: " . count($kota) . " kabupaten/kota\n";

$bandung = current(array_filter($kota, fn ($r) => $r['name'] === 'Kota Bandung'));
$kecamatan = wilayah("api/districts/{$bandung['id']}.json");
echo "{$bandung['name']}: " . count($kecamatan) . " kecamatan\n";
