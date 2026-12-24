'use strict';

/**
 * Mengubah batas wilayah dari cahyadsn/wilayah_boundaries menjadi GeoJSON.
 *
 * Jalankan: npm run boundaries
 *
 * Hanya provinsi dan kabupaten/kota yang diambil. Batas kecamatan dan desa di
 * hulu berukuran lebih dari 100 MB, terlalu besar untuk disajikan lewat
 * GitHub Pages maupun dirawat di dalam repositori ini.
 *
 * Koordinat hulu berurutan [lintang, bujur]; GeoJSON mensyaratkan
 * [bujur, lintang], jadi setiap titik ditukar.
 */

const fs = require('fs');
const path = require('path');
const { readTuples } = require('./lib/sql');
const { pathToGeometry, countPoints } = require('./lib/geo');
const csv = require('./lib/csv');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, '.cache', 'boundaries');
const DATA = path.join(ROOT, 'data', 'boundaries');

const BASE = 'https://raw.githubusercontent.com/cahyadsn/wilayah_boundaries/main/db/';

/**
 * Toleransi penyederhanaan dalam derajat. 0,0005 derajat kira-kira 55 meter di
 * garis khatulistiwa — cukup halus untuk peta web, dan memangkas ukuran berkas
 * sekitar setengahnya. Pemakai yang butuh ketelitian penuh sebaiknya mengambil
 * langsung dari sumber hulu.
 */
const TOLERANCE = 0.0005;

/** Lima angka di belakang koma, kira-kira satu meter. */
const DIGITS = 5;

/** Berkas provinsi dipecah delapan, berkas kabupaten satu per provinsi. */
const PROV_FILES = Array.from({ length: 8 }, (_, i) => `prov/wilayah_boundaries_prov_${i + 1}.sql`);

async function download(relative) {
  // path.basename membuang bagian direktori apa pun yang terselip, sehingga
  // nama berkas singgahan tidak bisa keluar dari folder .cache/boundaries.
  const target = path.join(CACHE, path.basename(relative.replaceAll('/', '_')));
  if (fs.existsSync(target)) return fs.readFileSync(target, 'utf8');

  const url = BASE + relative;
  process.stdout.write(`  unduh ${relative} ... `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} menjawab HTTP ${res.status}`);
  const text = await res.text();
  fs.writeFileSync(target, text, 'utf8');
  console.log(`${(text.length / 1024).toFixed(0)} KB`);
  return text;
}

function parse(text) {
  const out = [];
  for (const row of readTuples(text)) {
    const [kode, nama, lat, lng, jalur] = row;
    if (typeof kode !== 'string' || kode === '') continue;
    let parsed;
    try {
      parsed = JSON.parse(String(jalur));
    } catch {
      console.warn(`  Dilewati, path ${kode} bukan JSON yang sah`);
      continue;
    }
    const geometry = pathToGeometry(parsed, { tolerance: TOLERANCE, digits: DIGITS });
    if (!geometry) {
      console.warn(`  Dilewati, geometri ${kode} kosong setelah disederhanakan`);
      continue;
    }
    out.push({ kode, nama: String(nama), lat, lng, geometry });
  }
  return out;
}

const feature = (row) => ({
  type: 'Feature',
  properties: {
    code: row.kode,
    id: row.kode.replace(/\./g, ''),
    name: row.nama,
    latitude: typeof row.lat === 'number' ? row.lat : null,
    longitude: typeof row.lng === 'number' ? row.lng : null,
  },
  geometry: row.geometry,
});

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value), 'utf8');
  return fs.statSync(file).size;
}

async function main() {
  fs.mkdirSync(CACHE, { recursive: true });
  fs.mkdirSync(DATA, { recursive: true });

  // Daftar provinsi dipakai untuk mengetahui berkas kabupaten mana yang ada.
  const provinceCodes = csv
    .parseStrict(
      fs.readFileSync(path.join(ROOT, 'data', 'provinces.csv'), 'utf8'),
      csv.HEADERS['provinces.csv'],
      'data/provinces.csv'
    )
    .map((row) => row.code);

  console.log('Batas provinsi');
  const provinces = [];
  for (const file of PROV_FILES) provinces.push(...parse(await download(file)));
  provinces.sort((a, b) => a.kode.localeCompare(b.kode));
  const provSize = writeJson(path.join(DATA, 'provinces.geojson'), {
    type: 'FeatureCollection',
    features: provinces.map(feature),
  });
  console.log(
    `  ${provinces.length} provinsi, ${countAll(provinces).toLocaleString('id-ID')} titik, ${(provSize / 1024 / 1024).toFixed(2)} MB`
  );

  console.log('Batas kabupaten/kota');
  let totalRegencies = 0;
  let totalSize = 0;
  for (const code of provinceCodes) {
    // Kode provinsi masuk ke URL dan ke nama berkas, jadi bentuknya dipastikan
    // dua angka lebih dulu. Nilai seperti "../x" tidak boleh sampai ke sana.
    if (!/^\d{2}$/.test(code)) {
      throw new Error(`Kode provinsi tidak aman dipakai sebagai alamat: ${JSON.stringify(code)}`);
    }
    let text;
    try {
      text = await download(`kab/wilayah_boundaries_kab_${code}.sql`);
    } catch (err) {
      console.warn(`  Provinsi ${code} belum punya berkas batas kabupaten: ${err.message}`);
      continue;
    }
    const rows = parse(text).sort((a, b) => a.kode.localeCompare(b.kode));
    totalRegencies += rows.length;
    totalSize += writeJson(path.join(DATA, 'regencies', `${code}.geojson`), {
      type: 'FeatureCollection',
      features: rows.map(feature),
    });
  }
  console.log(
    `  ${totalRegencies} kabupaten/kota dalam ${provinceCodes.length} berkas, ${(totalSize / 1024 / 1024).toFixed(2)} MB`
  );

  console.log('\nSelesai.');
}

const countAll = (rows) => rows.reduce((total, row) => total + countPoints(row.geometry), 0);

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
