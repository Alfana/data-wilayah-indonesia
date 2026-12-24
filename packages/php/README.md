# alfana/wilayah-indonesia

Data wilayah administrasi Indonesia untuk PHP dan Laravel, bekerja **tanpa
jaringan**. Tidak ada panggilan HTTP, tidak ada kunci API.

Sesuai Keputusan Menteri Dalam Negeri Nomor 300.2.2-2430 Tahun 2025: 38
provinsi, 514 kabupaten/kota, 7.285 kecamatan, 83.762 desa/kelurahan berikut
kode pos, dan 17.374 pulau.

## Pasang

```bash
composer require alfana/wilayah-indonesia
```

## PHP biasa

```php
use Alfana\Wilayah\Wilayah;

Wilayah::provinces();              // 38 provinsi
Wilayah::regencies('32');          // kabupaten/kota di Jawa Barat
Wilayah::districts('3273');        // kecamatan di Kota Bandung
Wilayah::villages('327301');       // desa/kelurahan di satu kecamatan
Wilayah::postalCode('3273011001'); // "40152"
Wilayah::search('bandung');
Wilayah::changes('91.01');         // nasib kode lama
```

## Laravel

Paket ini menemukan dirinya sendiri; tidak perlu mendaftarkan provider.

```php
use Alfana\Wilayah\Facades\Wilayah;

Route::get('/provinsi', fn () => Wilayah::provinces());
Route::get('/kabupaten/{provinsi}', fn (string $provinsi) => Wilayah::regencies($provinsi));
```

### Memasukkan ke basis data

Bila Anda memerlukan relasi, join, atau pencarian SQL:

```bash
php artisan vendor:publish --tag=wilayah-migrations
php artisan migrate
php artisan wilayah:seed
```

Hanya sebagian:

```bash
php artisan wilayah:seed --only=provinces --only=regencies --fresh
```

Pengaturan dapat disalin dan diubah:

```bash
php artisan vendor:publish --tag=wilayah-config
```

`config/wilayah.php` mengatur awalan nama tabel, letak berkas data, dan tingkat
mana saja yang diisi secara bawaan. Buang `villages` dari daftar `seed` bila
83.762 baris terasa berlebihan.

### Validasi masukan

```php
$request->validate([
    'province_id' => ['required', 'string', 'exists:provinces,id'],
    'village_id' => ['required', 'string', 'size:10'],
]);
```

Tanpa tabel, periksa langsung:

```php
abort_if(Wilayah::find($request->input('village_id')) === null, 422);
```

## Migrasi dari kode 2022

```php
$perubahan = Wilayah::changes('91.01');
// ['status' => 'moved', 'new_code' => '93.01', 'confidence' => 'by_name', ...]
```

`confidence` bernilai `by_name` berarti pasangan itu disimpulkan dari kesamaan
nama, bukan dari dokumen resmi. Periksa sendiri sebelum dipakai memigrasikan
data produksi.

## Lisensi

MIT. Data bersumber dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah)
dan repositori terkaitnya, juga berlisensi MIT.

Repositori: <https://github.com/Alfana/data-wilayah-indonesia>
