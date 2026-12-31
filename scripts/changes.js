'use strict';

/**
 * Membandingkan kode wilayah 2022 dengan kode yang berlaku sekarang, lalu
 * menulis data/changes.csv.
 *
 * Jalankan: npm run changes
 *
 * Gunanya untuk memigrasikan basis data yang terlanjur memakai kode lama.
 * Pencocokan lewat kode bersifat pasti. Pencocokan lewat nama bersifat dugaan
 * dan ditandai sebagai dugaan, bukan kepastian — lihat kolom `confidence`.
 */

const fs = require('fs');
const path = require('path');
const { readTuples } = require('./lib/sql');
const csv = require('./lib/csv');
const i18n = require('./lib/i18n');

/**
 * Satu baris data/changes.csv.
 *
 * Alasan disimpan sebagai kode tetap di note_code, lalu kalimatnya diturunkan
 * dalam bahasa Indonesia dan Inggris. Dengan begitu program bisa bersandar
 * pada note_code yang tidak berubah-ubah, sementara manusia tetap mendapat
 * kalimat yang terbaca dalam bahasanya.
 */
function barisPerubahan(oldCode, oldName, status, newCode, newName, confidence, noteCode) {
  return [
    oldCode,
    oldName,
    status,
    newCode,
    newName,
    confidence,
    i18n.noteText(noteCode, 'id'),
    i18n.noteText(noteCode, 'en'),
    noteCode,
  ];
}

const ROOT = path.join(__dirname, '..');
const CACHE = path.join(ROOT, '.cache');
const DATA = path.join(ROOT, 'data');

const level = (kode) => kode.split('.').length;
const parentOf = (kode) => kode.slice(0, kode.lastIndexOf('.'));

/**
 * Menyamakan cara penulisan supaya perbedaan gaya tidak terbaca sebagai
 * penggantian nama.
 *
 * Data 2022 menulis provinsi dan kabupaten dengan huruf besar seluruhnya dan
 * menyingkat "KAB.", sedangkan data sekarang memakai "Kabupaten" dengan huruf
 * kapital di awal kata.
 */
function normalize(name) {
  return String(name)
    .toUpperCase()
    .replace(/^KAB\.\s*/, 'KABUPATEN ')
    .replace(/^KOTA ADM\.?\s*/, 'KOTA ADMINISTRASI ')
    .replace(/[^A-Z0-9 ]/g, '')
    .replace(/\s+/g, ' ')
    .trim();
}

function main() {
  const arsip = path.join(CACHE, 'wilayah_2022.sql');
  if (!fs.existsSync(arsip)) {
    throw new Error('Berkas .cache/wilayah_2022.sql belum ada. Jalankan "npm run fetch" dulu.');
  }

  const lama = new Map();
  for (const row of readTuples(fs.readFileSync(arsip, 'utf8'))) {
    if (typeof row[0] !== 'string' || row[0] === '') continue;
    lama.set(row[0], String(row[1]).replace(/\s+/g, ' ').trim());
  }

  const baru = new Map();
  for (const file of ['provinces', 'regencies', 'districts', 'villages']) {
    const name = `${file}.csv`;
    for (const row of csv.parseStrict(
      fs.readFileSync(path.join(DATA, name), 'utf8'),
      csv.HEADERS[name],
      `data/${name}`
    )) {
      baru.set(row.code, row.name);
    }
  }

  const rows = [];
  const hitung = {
    unchanged: 0,
    reformatted: 0,
    renamed: 0,
    moved: 0,
    removed: 0,
    added: 0,
  };

  /**
   * Peta kode lama ke kode baru, diisi tingkat demi tingkat.
   *
   * Urutannya penting. Kabupaten di Papua pindah ke provinsi yang baru
   * dibentuk, jadi rantai induk lamanya tidak lagi cocok dengan yang sekarang.
   * Begitu satu kabupaten dipetakan, kecamatan di bawahnya bisa dicocokkan
   * memakai induk barunya, dan seterusnya sampai desa.
   */
  const petaKode = new Map();

  /**
   * Provinsi yang belum ada pada 2022, yaitu hasil pemekaran.
   *
   * Hanya ke provinsi inilah kecamatan dan desa boleh dicocokkan lintas
   * provinsi. Tanpa pagar ini, satu nama desa yang kebetulan unik bisa
   * dipasangkan ke ujung Indonesia yang lain.
   */
  const provinsiBaru = new Set(
    [...baru.keys()].filter((k) => level(k) === 1 && !lama.has(k))
  );

  /** Kode baru yang sudah dipakai sebagai penerus, agar tidak dipakai dua kali. */
  const terpakai = new Set();

  const indukBaru = (kode) => {
    if (!kode.includes('.')) return '';
    const induk = parentOf(kode);
    return petaKode.get(induk) ?? induk;
  };

  for (let tingkat = 1; tingkat <= 4; tingkat++) {
    const kodeLama = [...lama.keys()].filter((k) => level(k) === tingkat);

    // Calon penerus: kode yang berlaku sekarang, setingkat, dan tidak ada
    // pada data 2022.
    const calon = new Map();
    // Calon yang dikelompokkan hanya berdasarkan nama, tanpa melihat induk.
    // Dipakai sebagai cadangan untuk wilayah yang pindah induk, seperti
    // kabupaten Papua yang berpindah ke provinsi hasil pemekaran.
    const calonNama = new Map();
    for (const [kode, nama] of baru) {
      if (level(kode) !== tingkat || lama.has(kode) || terpakai.has(kode)) continue;
      const kunci = `${normalize(nama)}|${kode.includes('.') ? parentOf(kode) : ''}`;
      if (!calon.has(kunci)) calon.set(kunci, []);
      calon.get(kunci).push(kode);
      const kunciNama = normalize(nama);
      if (!calonNama.has(kunciNama)) calonNama.set(kunciNama, []);
      calonNama.get(kunciNama).push(kode);
    }

    for (const kode of kodeLama) {
      const nama = lama.get(kode);

      if (baru.has(kode)) {
        petaKode.set(kode, kode);
        const namaBaru = baru.get(kode);
        if (namaBaru === nama) {
          hitung.unchanged++;
          continue; // Tidak berubah sama sekali, tidak perlu dicatat.
        }
        const status = normalize(namaBaru) === normalize(nama) ? 'reformatted' : 'renamed';
        hitung[status]++;
        rows.push(barisPerubahan(kode, nama, status, kode, namaBaru, 'exact', ''));
        continue;
      }

      // Kode hilang. Cari penerus bernama sama di bawah induk yang sudah
      // dipetakan.
      const kunci = `${normalize(nama)}|${indukBaru(kode)}`;
      let cocok = (calon.get(kunci) ?? []).filter((k) => !terpakai.has(k));
      let alasan = 'matched_by_name_same_parent';

      // Cadangan: wilayah yang pindah induk. Hanya diterima bila namanya
      // unik di seluruh Indonesia pada tingkat itu, supaya nama yang lazim
      // berulang tidak salah dipasangkan.
      if (cocok.length === 0) {
        const seNegeri = (calonNama.get(normalize(nama)) ?? [])
          .filter((k) => !terpakai.has(k))
          .filter(
            (k) =>
              tingkat <= 2 ||
              k.slice(0, 2) === kode.slice(0, 2) ||
              provinsiBaru.has(k.slice(0, 2))
          );
        if (seNegeri.length === 1) {
          cocok = seNegeri;
          alasan = 'matched_by_unique_name_nationwide';
        }
      }

      if (cocok.length === 1) {
        petaKode.set(kode, cocok[0]);
        terpakai.add(cocok[0]);
        hitung.moved++;
        rows.push(barisPerubahan(kode, nama, 'moved', cocok[0], baru.get(cocok[0]), 'by_name', alasan));
      } else {
        hitung.removed++;
        rows.push(
          barisPerubahan(
            kode,
            nama,
            'removed',
            '',
            '',
            'exact',
            cocok.length > 1 ? 'ambiguous_successors' : ''
          )
        );
      }
    }
  }

  for (const [kode, nama] of baru) {
    if (lama.has(kode) || terpakai.has(kode)) continue;
    hitung.added++;
    rows.push(barisPerubahan(kode, nama, 'added', kode, nama, 'exact', ''));
  }

  rows.sort((a, b) => (a[0] || a[3]).localeCompare(b[0] || b[3]));

  fs.writeFileSync(
    path.join(DATA, 'changes.csv'),
    csv.stringify(
      [
        'old_code',
        'old_name',
        'status',
        'new_code',
        'new_name',
        'confidence',
        'note',
        'note_en',
        'note_code',
      ],
      rows
    ),
    'utf8'
  );

  console.log('Perbandingan kode 2022 dengan kode yang berlaku sekarang');
  console.log(`  tidak berubah          ${String(hitung.unchanged).padStart(7)}`);
  console.log(`  penulisan disesuaikan  ${String(hitung.reformatted).padStart(7)}`);
  console.log(`  nama diganti           ${String(hitung.renamed).padStart(7)}`);
  console.log(`  pindah kode (dugaan)   ${String(hitung.moved).padStart(7)}`);
  console.log(`  dihapus                ${String(hitung.removed).padStart(7)}`);
  console.log(`  baru                   ${String(hitung.added).padStart(7)}`);
  console.log(`\n  tulis data/changes.csv — ${rows.length.toLocaleString('id-ID')} baris`);
}

main();
