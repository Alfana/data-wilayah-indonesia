<?php

declare(strict_types=1);

return [
    /*
     * Letak berkas data. Kosongkan untuk memakai berkas bawaan paket.
     * Isi hanya bila Anda ingin menunjuk salinan sendiri, misalnya hasil
     * "npm run pack:php" dari repositori data-wilayah-indonesia.
     */
    'data_path' => env('WILAYAH_DATA_PATH', ''),

    /*
     * Awalan nama tabel yang dibuat oleh migrasi dan diisi oleh
     * "php artisan wilayah:seed".
     */
    'table_prefix' => env('WILAYAH_TABLE_PREFIX', ''),

    /*
     * Tingkat yang ikut diisi saat menjalankan "php artisan wilayah:seed".
     * Buang 'villages' bila 83.762 baris terasa berlebihan untuk aplikasi Anda.
     */
    'seed' => ['provinces', 'regencies', 'districts', 'villages', 'islands'],
];
