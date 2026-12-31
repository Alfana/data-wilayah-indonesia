<?php

declare(strict_types=1);

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration
{
    private function table(string $name): string
    {
        return config('wilayah.table_prefix', '') . $name;
    }

    public function up(): void
    {
        Schema::create($this->table('provinces'), function (Blueprint $table): void {
            $table->string('id', 2)->primary();
            $table->string('code', 2)->unique();
            $table->string('name', 100)->index();
        });

        Schema::create($this->table('regencies'), function (Blueprint $table): void {
            $table->string('id', 4)->primary();
            $table->string('code', 5)->unique();
            $table->string('province_id', 2)->index();
            $table->string('name', 100)->index();
            // Istilah resmi Kepmendagri. type_en adalah padanan Inggris yang
            // lazim, bukan padanan hukum.
            $table->enum('type', ['KABUPATEN', 'KOTA']);
            $table->enum('type_en', ['REGENCY', 'CITY']);
        });

        Schema::create($this->table('districts'), function (Blueprint $table): void {
            $table->string('id', 6)->primary();
            $table->string('code', 8)->unique();
            $table->string('regency_id', 4)->index();
            $table->string('name', 100)->index();
        });

        Schema::create($this->table('villages'), function (Blueprint $table): void {
            $table->string('id', 10)->primary();
            $table->string('code', 13)->unique();
            $table->string('district_id', 6)->index();
            $table->string('name', 100)->index();
            $table->enum('type', ['DESA', 'KELURAHAN']);
            $table->enum('type_en', ['VILLAGE', 'URBAN_VILLAGE']);
            $table->string('postal_code', 5)->nullable()->index();
        });

        Schema::create($this->table('islands'), function (Blueprint $table): void {
            $table->string('id', 9)->primary();
            $table->string('code', 11)->unique();
            $table->string('province_id', 2)->index();
            // Null bila pulau tercatat di tingkat provinsi saja.
            $table->string('regency_id', 4)->nullable()->index();
            $table->string('name', 100)->index();
            $table->decimal('latitude', 10, 6)->nullable();
            $table->decimal('longitude', 10, 6)->nullable();
            $table->string('status', 20)->nullable();
            $table->string('status_en', 20)->nullable();
            $table->decimal('area_km2', 14, 4)->nullable();
            $table->string('notes', 255)->nullable();
        });
    }

    public function down(): void
    {
        foreach (['islands', 'villages', 'districts', 'regencies', 'provinces'] as $name) {
            Schema::dropIfExists($this->table($name));
        }
    }
};
