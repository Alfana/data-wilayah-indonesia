'use strict';

/**
 * Mengubah dump SQL kode wilayah menjadi berkas CSV terkurasi di folder data/.
 *
 * Jalankan: npm run import
 *
 * Berkas sumber diunduh lebih dulu oleh `npm run fetch` ke folder .cache/.
 * Folder .cache/ tidak ikut masuk repositori; data/ yang masuk, karena itulah
 * yang dirawat dan ditinjau manusia.
 */

const fs = require('fs');
const path = require('path');
const { readTuples } = require('./lib/sql');
const csv = require('./lib/csv');

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const DATA = path.join(ROOT, 'data');

/** Kode wilayah tanpa titik, dipakai sebagai id numerik. */
const toId = (kode) => kode.replace(/\./g, '');

/** Kode induk: "11.01.01.2001" -> "11.01.01". */
const parentOf = (kode) => kode.slice(0, kode.lastIndexOf('.'));

function level(kode) {
  return kode.split('.').length; // 1=provinsi, 2=kab/kota, 3=kecamatan, 4=desa/kelurahan
}

/** Status penghunian pulau menurut kode di data hulu. */
function islandStatus(raw) {
  const code = String(raw ?? '').trim().toUpperCase();
  if (code === 'BP') return 'BERPENGHUNI';
  if (code === 'TBP') return 'TIDAK BERPENGHUNI';
  return '';
}

function regencyType(name) {
  return /^kota\b/i.test(name) ? 'KOTA' : 'KABUPATEN';
}

/**
 * Dua digit pertama kode desa menentukan statusnya menurut Kepmendagri:
 * 1xxx kelurahan, 2xxx desa.
 */
function villageType(kode) {
  const last = kode.slice(kode.lastIndexOf('.') + 1);
  return last.startsWith('1') ? 'KELURAHAN' : 'DESA';
}

/**
 * Daftar koreksi yang diterapkan atas data hulu, supaya perubahan apa pun
 * terhadap sumber tetap terlihat dan bisa ditinjau.
 * @type {Array<{code: string, field: string, from: string, to: string, reason: string}>}
 */
const corrections = [];

/**
 * Merapikan nama wilayah: membuang spasi di tepi dan merapatkan spasi ganda.
 * Ejaan dan kapitalisasi tidak diubah — itu wewenang Kemendagri, bukan skrip ini.
 */
function cleanName(kode, raw, field = 'name') {
  // \s mencakup tab dan baris baru, jadi karakter kendali yang terselip di
  // data hulu ikut terangkat menjadi spasi biasa lalu dibuang.
  const cleaned = String(raw).replace(/\s+/g, ' ').trim();
  if (cleaned !== raw) {
    corrections.push({
      code: kode,
      field,
      from: raw,
      to: cleaned,
      reason: 'spasi berlebih atau karakter kendali dirapikan',
    });
  }
  return cleaned;
}

function readCache(file) {
  const full = path.join(CACHE, file);
  if (!fs.existsSync(full)) {
    throw new Error(
      `Berkas sumber ${file} belum ada di .cache/. Jalankan "npm run fetch" lebih dulu.`
    );
  }
  return fs.readFileSync(full, 'utf8');
}

function main() {
  fs.mkdirSync(DATA, { recursive: true });

  console.log('Membaca wilayah.sql ...');
  const wilayah = readTuples(readCache('wilayah.sql'))
    .filter((row) => typeof row[0] === 'string' && row[0] !== '')
    .map(([kode, nama]) => ({
      kode: String(kode),
      nama: cleanName(String(kode), String(nama)),
    }));

  console.log(`  ${wilayah.length.toLocaleString('id-ID')} baris wilayah terbaca`);

  const provinces = [];
  const regencies = [];
  const districts = [];
  const villages = [];

  for (const { kode, nama } of wilayah) {
    switch (level(kode)) {
      case 1:
        provinces.push([kode, toId(kode), nama]);
        break;
      case 2:
        regencies.push([
          kode,
          toId(kode),
          parentOf(kode),
          toId(parentOf(kode)),
          nama,
          regencyType(nama),
        ]);
        break;
      case 3:
        districts.push([kode, toId(kode), parentOf(kode), toId(parentOf(kode)), nama]);
        break;
      case 4:
        villages.push([
          kode,
          toId(kode),
          parentOf(kode),
          toId(parentOf(kode)),
          nama,
          villageType(kode),
        ]);
        break;
      default:
        console.warn(`  Dilewati, kode tidak dikenali: ${kode}`);
    }
  }

  console.log('Membaca wilayah_kodepos.sql ...');
  const postalByCode = new Map();
  for (const row of readTuples(readCache('wilayah_kodepos.sql'))) {
    const [kode, kodepos] = row;
    if (typeof kode !== 'string' || kode === '') continue;
    const bersih = String(kodepos ?? '').trim();
    if (bersih !== '') postalByCode.set(kode, bersih);
  }
  console.log(`  ${postalByCode.size.toLocaleString('id-ID')} kode pos terbaca`);

  let tanpaKodePos = 0;
  for (const row of villages) {
    const kodepos = postalByCode.get(row[0]) ?? '';
    if (kodepos === '') tanpaKodePos++;
    row.push(kodepos);
  }
  if (tanpaKodePos > 0)
    console.log(`  ${tanpaKodePos.toLocaleString('id-ID')} desa/kelurahan belum punya kode pos`);

  console.log('Membaca wilayah_pulau.sql ...');
  const islands = [];
  for (const row of readTuples(readCache('wilayah_pulau.sql'))) {
    const [kode, nama, lat, lng, status, luas, catatan] = row;
    if (typeof kode !== 'string' || kode === '') continue;
    // Kabupaten/kota "00" berarti pulau itu tercatat di tingkat provinsi dan
    // belum dibagi ke kabupaten/kota mana pun. Kolom kabupaten dikosongkan,
    // bukan diisi kode yang tidak ada.
    const kodeKabupaten = parentOf(kode);
    const diProvinsiSaja = kodeKabupaten.endsWith('.00');
    islands.push([
      kode,
      toId(kode),
      kode.slice(0, 2),
      kode.slice(0, 2),
      diProvinsiSaja ? '' : kodeKabupaten,
      diProvinsiSaja ? '' : toId(kodeKabupaten),
      cleanName(String(kode), String(nama)),
      lat ?? '',
      lng ?? '',
      islandStatus(status),
      luas ?? '',
      catatan == null ? '' : cleanName(String(kode), String(catatan), 'notes'),
    ]);
  }
  console.log(`  ${islands.length.toLocaleString('id-ID')} pulau terbaca`);

  console.log('Membaca wilayah_level_1_2.sql ...');
  const meta = [];
  for (const row of readTuples(readCache('wilayah_level_1_2.sql'))) {
    const [kode, , ibukota, lat, lng, elv, tz, luas, penduduk] = row;
    if (typeof kode !== 'string' || kode === '') continue;
    meta.push([
      kode,
      toId(kode),
      ibukota == null ? '' : cleanName(String(kode), String(ibukota), 'capital'),
      lat ?? '',
      lng ?? '',
      elv ?? '',
      tz ?? '',
      luas ?? '',
      penduduk ?? '',
    ]);
  }
  console.log(`  ${meta.length.toLocaleString('id-ID')} baris metadata terbaca`);

  write('provinces.csv', ['code', 'id', 'name'], provinces);
  write(
    'regencies.csv',
    ['code', 'id', 'province_code', 'province_id', 'name', 'type'],
    regencies
  );
  write(
    'districts.csv',
    ['code', 'id', 'regency_code', 'regency_id', 'name'],
    districts
  );
  write(
    'villages.csv',
    ['code', 'id', 'district_code', 'district_id', 'name', 'type', 'postal_code'],
    villages
  );
  write(
    'islands.csv',
    [
      'code',
      'id',
      'province_code',
      'province_id',
      'regency_code',
      'regency_id',
      'name',
      'latitude',
      'longitude',
      'status',
      'area_km2',
      'notes',
    ],
    islands
  );
  write(
    'meta.csv',
    [
      'code',
      'id',
      'capital',
      'latitude',
      'longitude',
      'elevation_m',
      'timezone_utc_offset',
      'area_km2',
      'population',
    ],
    meta
  );

  writeCorrections(corrections);
  console.log(
    `  tulis data/corrections.json — ${corrections.length} koreksi atas data hulu`
  );

  console.log('\nSelesai.');
}

// generated_at menandai kapan daftar koreksi terakhir BERUBAH, bukan kapan
// skrip terakhir dijalankan. Kalau stempel waktu ditulis ulang setiap impor,
// berkas ini selalu berbeda dari yang ada di git meski isinya sama, sehingga
// pemeriksaan data hulu mengira ada pembaruan dan membuka pull request kosong
// setiap minggu. Karena itu nilai lama dipertahankan selama koreksinya sama.
function writeCorrections(corrections) {
  const target = path.join(DATA, 'corrections.json');
  const isi = {
    note:
      'Perubahan yang diterapkan atas data hulu saat impor. Daftar ini dibangkitkan ulang setiap kali "npm run import" dijalankan.',
    generated_at: new Date().toISOString(),
    count: corrections.length,
    corrections,
  };

  try {
    const lama = JSON.parse(fs.readFileSync(target, 'utf8'));
    const samaIsinya =
      JSON.stringify(lama.corrections) === JSON.stringify(corrections);
    if (samaIsinya && typeof lama.generated_at === 'string') {
      isi.generated_at = lama.generated_at;
    }
  } catch (e) {
    // Berkas belum ada atau rusak: pakai stempel waktu sekarang.
  }

  fs.writeFileSync(target, JSON.stringify(isi, null, 2) + '\n', 'utf8');
}

function write(name, header, rows) {
  const target = path.join(DATA, name);
  fs.writeFileSync(target, csv.stringify(header, rows), 'utf8');
  console.log(`  tulis data/${name} — ${rows.length.toLocaleString('id-ID')} baris`);
}

main();
