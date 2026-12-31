'use strict';

/**
 * Memeriksa bahwa keluaran di dist/ benar-benar sesuai berkas skema di schema/.
 *
 * Jalankan: npm run check-schema  (dijalankan juga oleh npm run build di CI)
 *
 * Yang diperiksa hanya bagian JSON Schema yang dipakai berkas-berkas ini:
 * type, required, additionalProperties, enum, pattern, minimum, maximum, dan
 * minLength. Ini sengaja bukan pustaka validator umum — tujuannya memastikan
 * skema yang diterbitkan tidak diam-diam menyimpang dari data, tanpa menambah
 * dependensi.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SCHEMA = path.join(ROOT, 'schema');
const DIST = path.join(ROOT, 'dist');

let errors = [];
const fail = (message) => errors.push(message);

const typeOf = (value) => {
  if (value === null) return 'null';
  if (Array.isArray(value)) return 'array';
  if (Number.isInteger(value)) return 'integer';
  return typeof value;
};

/** Mencocokkan satu nilai dengan satu skema. */
function check(value, schema, where) {
  if (schema.const !== undefined) {
    if (value !== schema.const)
      fail(`${where}: nilai ${JSON.stringify(value)}, seharusnya ${JSON.stringify(schema.const)}`);
    return;
  }

  if (schema.enum) {
    if (!schema.enum.includes(value))
      fail(`${where}: nilai ${JSON.stringify(value)} tidak ada dalam enum`);
    return;
  }

  if (schema.type) {
    const allowed = Array.isArray(schema.type) ? schema.type : [schema.type];
    const actual = typeOf(value);
    const ok = allowed.some((t) => t === actual || (t === 'number' && actual === 'integer'));
    if (!ok) {
      fail(`${where}: bertipe ${actual}, seharusnya ${allowed.join(' atau ')}`);
      return;
    }
  }

  if (value === null) return;

  if (typeof value === 'string') {
    // Pola hanya berlaku untuk string. Pada tipe gabungan seperti
    // ["string", "null"], null sudah dilepas di atas.
    if (schema.pattern && !new RegExp(schema.pattern).test(value))
      fail(`${where}: "${value}" tidak cocok dengan pola ${schema.pattern}`);
    if (schema.minLength !== undefined && value.length < schema.minLength)
      fail(`${where}: panjangnya ${value.length}, minimal ${schema.minLength}`);
  }

  if (typeof value === 'number') {
    if (schema.minimum !== undefined && value < schema.minimum)
      fail(`${where}: ${value} di bawah minimum ${schema.minimum}`);
    if (schema.maximum !== undefined && value > schema.maximum)
      fail(`${where}: ${value} di atas maksimum ${schema.maximum}`);
  }

  if (Array.isArray(value)) {
    if (schema.minItems !== undefined && value.length < schema.minItems)
      fail(`${where}: berisi ${value.length} unsur, minimal ${schema.minItems}`);
    if (schema.maxItems !== undefined && value.length > schema.maxItems)
      fail(`${where}: berisi ${value.length} unsur, maksimal ${schema.maxItems}`);

    // Draft 2020-12: prefixItems mengikat unsur di awal satu per satu,
    // items mengikat sisanya.
    const awal = schema.prefixItems ?? [];
    value.forEach((unsur, i) => {
      const sub = i < awal.length ? awal[i] : schema.items;
      if (sub) check(unsur, sub, `${where}[${i}]`);
    });
  }

  if (schema.type === 'object' || schema.properties) {
    for (const key of schema.required ?? []) {
      if (!(key in value)) fail(`${where}: kolom wajib "${key}" tidak ada`);
    }
    for (const [key, nilai] of Object.entries(value)) {
      const sub = schema.properties?.[key];
      if (!sub) {
        if (schema.additionalProperties === false)
          fail(`${where}: kolom "${key}" tidak dikenal dalam skema`);
        continue;
      }
      check(nilai, sub, `${where}.${key}`);
    }
  }
}

const baca = (file) => JSON.parse(fs.readFileSync(file, 'utf8'));

function main() {
  if (!fs.existsSync(DIST)) {
    console.error('Folder dist/ belum ada. Jalankan "npm run build" lebih dulu.');
    process.exit(1);
  }

  // Bentuk daftar: seluruh barisnya diperiksa.
  const kasus = [
    ['province', 'api/provinces.json', (d) => d],
    ['regency', 'api/regencies.json', (d) => d],
    ['district', 'api/districts.json', (d) => d],
    ['village', 'download/villages.json', (d) => d],
    ['island', 'api/islands.json', (d) => d],
    ['change', 'api/changes.json', (d) => d.rows],
    ['search-index', 'api/search-index.json', (d) => [d]],
    ['search-index-level', 'api/search-index/villages.json', (d) => [d]],
    ['search-index-level', 'api/search-index/islands.json', (d) => [d]],
    ['search-index-level', 'api/search-index/villages/32.json', (d) => [d]],
  ];

  let diperiksa = 0;
  for (const [nama, berkas, ambil] of kasus) {
    const file = path.join(DIST, berkas);
    if (!fs.existsSync(file)) {
      fail(`${berkas} tidak ada di dist/`);
      continue;
    }
    const schema = baca(path.join(SCHEMA, `${nama}.schema.json`));
    const rows = ambil(baca(file));
    rows.forEach((row, i) => check(row, schema, `${nama}[${i}]`));
    diperiksa += rows.length;
    const salah = errors.length;
    console.log(
      `  ${nama.padEnd(9)} ${rows.length.toLocaleString('id-ID').padStart(7)} baris` +
        (salah ? ` — ${salah} kesalahan terkumpul` : '')
    );
  }

  // Bentuk rincian: satu berkas per wilayah, puluhan ribu jumlahnya. Yang
  // diperiksa adalah contoh yang diambil merata, bukan seluruhnya. Bentuknya
  // lahir dari satu jalur kode yang sama untuk setiap baris, dan isi setiap
  // baris sudah diperiksa penuh oleh npm run validate serta oleh bentuk
  // daftar di atas; membaca 109 ribu berkas kecil satu per satu hanya
  // menambah menit pada setiap build tanpa menambah apa pun yang tertangkap.
  const rincian = [
    ['province-detail', 'api/province', 1],
    ['regency-detail', 'api/regency', 1],
    ['district-detail', 'api/district', 10],
    ['village-detail', 'api/village', 100],
    ['island-detail', 'api/island', 25],
  ];

  for (const [nama, dir, langkah] of rincian) {
    const folder = path.join(DIST, dir);
    if (!fs.existsSync(folder)) {
      fail(`${dir}/ tidak ada di dist/`);
      continue;
    }
    const schema = baca(path.join(SCHEMA, `${nama}.schema.json`));
    const semua = fs.readdirSync(folder).filter((f) => f.endsWith('.json')).sort();
    const contoh = semua.filter((_, i) => i % langkah === 0);
    // Berkas terakhir selalu ikut: kekeliruan sering mengintai di ujung.
    if (semua.length && contoh[contoh.length - 1] !== semua[semua.length - 1])
      contoh.push(semua[semua.length - 1]);

    for (const f of contoh)
      check(baca(path.join(folder, f)), schema, `${nama} ${f}`);
    diperiksa += contoh.length;

    const dari = langkah === 1 ? 'semuanya' : `contoh dari ${semua.length.toLocaleString('id-ID')}`;
    console.log(`  ${nama.padEnd(19)} ${contoh.length.toLocaleString('id-ID').padStart(7)} berkas — ${dari}`);
  }

  console.log(`\n${diperiksa.toLocaleString('id-ID')} baris diperiksa terhadap schema/`);

  if (errors.length) {
    console.error(`\n${errors.length} kesalahan`);
    for (const e of errors.slice(0, 30)) console.error(`  x ${e}`);
    if (errors.length > 30) console.error(`  ... dan ${errors.length - 30} lainnya`);
    process.exit(1);
  }
  console.log('Keluaran sesuai skema.');
}

/**
 * Memeriksa satu nilai terhadap satu skema dan mengembalikan daftar
 * kesalahannya, tanpa menyentuh hitungan milik main(). Dipakai pengujian,
 * supaya yang diuji adalah pemeriksa yang sama persis dengan yang dipakai
 * build, bukan salinannya.
 */
function periksaNilai(value, schema, where = 'nilai') {
  const simpan = errors;
  errors = [];
  check(value, schema, where);
  const hasil = errors;
  errors = simpan;
  return hasil;
}

module.exports = { periksaNilai };

if (require.main === module) main();
