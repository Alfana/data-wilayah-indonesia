<?php

declare(strict_types=1);

namespace Alfana\Wilayah\Console;

use Alfana\Wilayah\Wilayah;
use Illuminate\Console\Command;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Schema;

final class SeedWilayahCommand extends Command
{
    protected $signature = 'wilayah:seed
        {--fresh : Kosongkan tabel lebih dulu}
        {--only=* : Isi tingkat tertentu saja, misalnya --only=provinces --only=regencies}';

    protected $description = 'Mengisi tabel wilayah dari berkas data paket.';

    /** Kolom yang diisi untuk tiap tabel, searah dengan migrasi bawaan. */
    private const COLUMNS = [
        'provinces' => ['id', 'code', 'name'],
        'regencies' => ['id', 'code', 'province_id', 'name', 'type', 'type_en'],
        'districts' => ['id', 'code', 'regency_id', 'name'],
        'villages' => ['id', 'code', 'district_id', 'name', 'type', 'type_en', 'postal_code'],
        'islands' => [
            'id', 'code', 'province_id', 'regency_id', 'name',
            'latitude', 'longitude', 'status', 'status_en', 'area_km2', 'notes',
        ],
    ];

    public function handle(): int
    {
        $prefix = (string) config('wilayah.table_prefix', '');
        $only = (array) $this->option('only');
        $levels = $only !== [] ? $only : (array) config('wilayah.seed', array_keys(self::COLUMNS));

        foreach ($levels as $level) {
            if (! isset(self::COLUMNS[$level])) {
                $this->error("Tingkat tidak dikenal: {$level}");

                return self::FAILURE;
            }
        }

        foreach ($levels as $level) {
            $table = $prefix . $level;

            if (! Schema::hasTable($table)) {
                $this->error("Tabel {$table} belum ada. Jalankan \"php artisan migrate\" lebih dulu.");

                return self::FAILURE;
            }

            $rows = Wilayah::{$level}();
            $columns = self::COLUMNS[$level];

            if ($this->option('fresh')) {
                DB::table($table)->delete();
            }

            $this->getOutput()->write(str_pad($level, 12));
            $bar = $this->output->createProgressBar(count($rows));

            // Disisipkan per 500 baris: cukup besar untuk cepat, cukup kecil
            // untuk tidak melampaui batas jumlah parameter SQLite dan MySQL.
            foreach (array_chunk($rows, 500) as $chunk) {
                DB::table($table)->insertOrIgnore(array_map(
                    static function (array $row) use ($columns): array {
                        $out = [];
                        foreach ($columns as $column) {
                            $out[$column] = $row[$column] ?? null;
                        }

                        return $out;
                    },
                    $chunk
                ));
                $bar->advance(count($chunk));
            }

            $bar->finish();
            $this->newLine();
        }

        $meta = Wilayah::meta();
        $this->newLine();
        $this->info('Selesai. Dasar hukum: ' . ($meta['legal_basis']['number'] ?? 'tidak diketahui'));

        return self::SUCCESS;
    }
}
