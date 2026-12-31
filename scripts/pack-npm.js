'use strict';

/**
 * Menyalin data terkurasi ke dalam paket npm.
 *
 * Jalankan: npm run pack:npm
 *
 * Berkas hasilnya tidak ikut masuk repositori — ia dibangkitkan ulang dari
 * data/ supaya paket dan API statis tidak mungkin berbeda isinya.
 */

const fs = require('fs');
const path = require('path');
const csv = require('./lib/csv');
const i18n = require('./lib/i18n');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const DIST = path.join(ROOT, 'dist');
const TARGET = path.join(ROOT, 'packages', 'npm', 'data');

const num = (value) => (value === '' ? null : Number(value));
const text = (value) => (value === '' ? null : value);

const baca = (nama) =>
  csv.parseStrict(
    fs.readFileSync(path.join(DATA, nama), 'utf8'),
    csv.HEADERS[nama],
    `data/${nama}`
  );

function tulis(nama, rows) {
  const file = path.join(TARGET, `${nama}.json`);
  fs.writeFileSync(file, JSON.stringify(rows), 'utf8');
  const ukuran = fs.statSync(file).size;
  console.log(
    `  ${nama.padEnd(10)} ${String(Array.isArray(rows) ? rows.length : 1).padStart(7)} baris` +
      `  ${(ukuran / 1024 / 1024).toFixed(2)} MB`
  );
  return ukuran;
}

function main() {
  fs.mkdirSync(TARGET, { recursive: true });

  let total = 0;
  total += tulis(
    'provinces',
    baca('provinces.csv').map((r) => ({ id: r.id, code: r.code, name: r.name }))
  );
  total += tulis(
    'regencies',
    baca('regencies.csv').map((r) => ({
      id: r.id,
      code: r.code,
      province_id: r.province_id,
      province_code: r.province_code,
      name: r.name,
      type: r.type,
      type_en: i18n.translate(i18n.REGENCY_TYPE, r.type),
    }))
  );
  total += tulis(
    'districts',
    baca('districts.csv').map((r) => ({
      id: r.id,
      code: r.code,
      regency_id: r.regency_id,
      regency_code: r.regency_code,
      name: r.name,
    }))
  );
  total += tulis(
    'villages',
    baca('villages.csv').map((r) => ({
      id: r.id,
      code: r.code,
      district_id: r.district_id,
      district_code: r.district_code,
      name: r.name,
      type: r.type,
      type_en: i18n.translate(i18n.VILLAGE_TYPE, r.type),
      postal_code: text(r.postal_code),
    }))
  );
  total += tulis(
    'islands',
    baca('islands.csv').map((r) => ({
      id: r.id,
      code: r.code,
      province_id: r.province_id,
      province_code: r.province_code,
      regency_id: text(r.regency_id),
      regency_code: text(r.regency_code),
      name: r.name,
      latitude: num(r.latitude),
      longitude: num(r.longitude),
      status: text(r.status),
      status_en: i18n.translate(i18n.ISLAND_STATUS, r.status),
      area_km2: num(r.area_km2),
      notes: text(r.notes),
    }))
  );
  total += tulis(
    'changes',
    baca('changes.csv').map((r) => ({
      old_code: text(r.old_code),
      old_name: text(r.old_name),
      status: r.status,
      new_code: text(r.new_code),
      new_id: r.new_code === '' ? null : r.new_code.replace(/\./g, ''),
      new_name: text(r.new_name),
      confidence: r.confidence,
      note: text(r.note),
      note_en: text(r.note_en),
      note_code: text(r.note_code),
    }))
  );

  const metaFile = path.join(DIST, 'api', 'meta.json');
  if (!fs.existsSync(metaFile)) {
    throw new Error('dist/api/meta.json belum ada. Jalankan "npm run build" lebih dulu.');
  }
  total += tulis('meta', JSON.parse(fs.readFileSync(metaFile, 'utf8')));

  // README dan LICENSE ikut disertakan agar halaman paket di npm tidak kosong.
  fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(ROOT, 'packages', 'npm', 'LICENSE'));

  console.log(`\n  total ${(total / 1024 / 1024).toFixed(2)} MB`);
  console.log('\nSelesai. Paket siap diperiksa dengan "npm pack --dry-run" di packages/npm.');
}

main();
