# Memakai di Laravel

Dua cara, pilih sesuai kebutuhan. Memuat ke basis data cocok bila Anda perlu
relasi, pencarian, dan join. Memanggil API statis cocok bila Anda hanya
butuh daftar bertingkat di formulir.

## Cara 1 — muat ke basis data sendiri

Paling tepat untuk aplikasi yang perlu mengolah data wilayah.

### Migrasi

```php
// database/migrations/2026_01_01_000000_create_wilayah_tables.php
use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    public function up(): void
    {
        Schema::create('provinces', function (Blueprint $table) {
            $table->string('id', 2)->primary();
            $table->string('code', 2);
            $table->string('name', 100)->index();
        });

        Schema::create('regencies', function (Blueprint $table) {
            $table->string('id', 4)->primary();
            $table->string('code', 5);
            $table->string('province_id', 2)->index();
            $table->string('name', 100)->index();
            $table->string('type', 10);
        });

        Schema::create('districts', function (Blueprint $table) {
            $table->string('id', 7)->primary();
            $table->string('code', 8);
            $table->string('regency_id', 4)->index();
            $table->string('name', 100)->index();
        });

        Schema::create('villages', function (Blueprint $table) {
            $table->string('id', 10)->primary();
            $table->string('code', 13);
            $table->string('district_id', 7)->index();
            $table->string('name', 100)->index();
            $table->string('type', 10);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('villages');
        Schema::dropIfExists('districts');
        Schema::dropIfExists('regencies');
        Schema::dropIfExists('provinces');
    }
};
```

### Seeder

Mengambil CSV langsung dari rilis, lalu memasukkannya per 1.000 baris supaya
hemat memori. 83.762 desa dimuat dalam hitungan detik.

```php
// database/seeders/WilayahSeeder.php
namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;

class WilayahSeeder extends Seeder
{
    private const BASE = 'https://alfana.github.io/data-wilayah-indonesia/download/';

    public function run(): void
    {
        $this->load('provinces', ['code', 'id', 'name'], ['id', 'code', 'name']);
        $this->load('regencies', ['code', 'id', 'province_code', 'province_id', 'name', 'type'],
            ['id', 'code', 'province_id', 'name', 'type']);
        $this->load('districts', ['code', 'id', 'regency_code', 'regency_id', 'name'],
            ['id', 'code', 'regency_id', 'name']);
        $this->load('villages', ['code', 'id', 'district_code', 'district_id', 'name', 'type'],
            ['id', 'code', 'district_id', 'name', 'type']);
    }

    private function load(string $table, array $header, array $keep): void
    {
        $handle = fopen(self::BASE . "{$table}.csv", 'r');
        fgetcsv($handle); // lewati baris header

        $buffer = [];
        while (($row = fgetcsv($handle)) !== false) {
            $assoc = array_combine($header, $row);
            $buffer[] = array_intersect_key($assoc, array_flip($keep));

            if (count($buffer) === 1000) {
                DB::table($table)->insert($buffer);
                $buffer = [];
            }
        }

        if ($buffer !== []) {
            DB::table($table)->insert($buffer);
        }

        fclose($handle);
        $this->command->info("{$table} dimuat.");
    }
}
```

Jalankan:

```bash
php artisan migrate
php artisan db:seed --class=WilayahSeeder
```

### Model dan relasi

```php
class Province extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    public function regencies()
    {
        return $this->hasMany(Regency::class);
    }
}

class Regency extends Model
{
    public $incrementing = false;
    protected $keyType = 'string';
    public $timestamps = false;

    public function province()
    {
        return $this->belongsTo(Province::class);
    }

    public function districts()
    {
        return $this->hasMany(District::class);
    }
}
```

### Memuat ulang lewat SQL

Bila lebih suka sekali jalan, unduh `download/wilayah.sql` dan impor langsung.
Berkas itu berisi `CREATE TABLE` beserta seluruh isinya, dan sudah diuji pada
MySQL, MariaDB, PostgreSQL, serta SQLite.

```bash
mysql -u root -p nama_basis_data < wilayah.sql
```

## Cara 2 — panggil API statis

Cocok bila data wilayah hanya dipakai untuk mengisi dropdown bertingkat.
Cache disarankan, karena isinya jarang berubah.

```php
// app/Services/Wilayah.php
namespace App\Services;

use Illuminate\Support\Facades\Cache;
use Illuminate\Support\Facades\Http;

class Wilayah
{
    private const BASE = 'https://alfana.github.io/data-wilayah-indonesia/api/';

    public function provinces(): array
    {
        return $this->get('provinces.json');
    }

    public function regencies(string $provinceId): array
    {
        return $this->get("regencies/{$provinceId}.json");
    }

    public function districts(string $regencyId): array
    {
        return $this->get("districts/{$regencyId}.json");
    }

    public function villages(string $districtId): array
    {
        return $this->get("villages/{$districtId}.json");
    }

    private function get(string $path): array
    {
        return Cache::remember("wilayah:{$path}", now()->addDays(30), function () use ($path) {
            return Http::timeout(15)->get(self::BASE . $path)->throw()->json();
        });
    }
}
```

```php
// routes/web.php
Route::get('/wilayah/regencies/{province}', fn (string $province, Wilayah $w) =>
    $w->regencies($province));
```
