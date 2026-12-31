'use strict';

/**
 * CSV adalah format yang paling sering dibuka orang dengan Excel, dan
 * paling mudah rusak diam-diam: satu koma di dalam nama, satu tanda kutip,
 * satu baris baru, dan seluruh kolom bergeser tanpa ada yang mengeluh.
 */

const test = require('node:test');
const assert = require('node:assert');
const csv = require('../scripts/lib/csv');

test('nilai yang mengandung pemisah tetap utuh setelah pulang-pergi', () => {
  const header = ['id', 'name', 'note'];
  const rows = [
    ['11', 'Aceh', 'biasa'],
    ['12', 'Nama, dengan koma', 'tetap satu kolom'],
    ['13', 'Nama "dengan kutip"', 'kutip digandakan'],
    ['14', 'Nama\ndengan baris baru', 'tetap satu baris logis'],
    ['15', '', 'kosong bukan null'],
  ];

  const teks = csv.stringify(header, rows);
  const hasil = csv.parseStrict(teks, header, 'uji');

  assert.strictEqual(hasil.length, rows.length);
  rows.forEach((row, i) => {
    header.forEach((kolom, k) => {
      assert.strictEqual(hasil[i][kolom], row[k], `baris ${i} kolom ${kolom}`);
    });
  });
});

test('parseStrict menolak header yang tidak sesuai', () => {
  const teks = csv.stringify(['id', 'nama'], [['11', 'Aceh']]);
  assert.throws(
    () => csv.parseStrict(teks, ['id', 'name'], 'uji.csv'),
    /header .* tidak sesuai/,
    'kolom yang tertukar harus menggagalkan, bukan terbaca diam-diam sebagai kolom lain'
  );
});

test('parseStrict menolak baris yang jumlah kolomnya berbeda', () => {
  const teks = 'id,name\n11,Aceh\n12\n';
  assert.throws(() => csv.parseStrict(teks, ['id', 'name'], 'uji.csv'), /baris 3 punya 1 kolom/);
});

test('parseStrict menolak berkas kosong', () => {
  assert.throws(() => csv.parseStrict('', ['id'], 'uji.csv'), /berkas kosong/);
});

test('CRLF dibaca sama dengan LF', () => {
  const lf = csv.parseStrict('id,name\n11,Aceh\n', ['id', 'name'], 'uji');
  const crlf = csv.parseStrict('id,name\r\n11,Aceh\r\n', ['id', 'name'], 'uji');
  assert.deepStrictEqual(crlf, lf, 'berkas yang pernah lewat Windows harus terbaca sama');
});

test('setiap berkas di data/ punya susunan kolom resmi', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const DATA = path.join(__dirname, '..', 'data');

  for (const [nama, header] of Object.entries(csv.HEADERS)) {
    const file = path.join(DATA, nama);
    if (!fs.existsSync(file)) continue;
    const teks = fs.readFileSync(file, 'utf8');
    // Melempar bila headernya bergeser, kolomnya kurang, atau barisnya rusak.
    const rows = csv.parseStrict(teks, header, nama);
    assert.ok(rows.length > 0, `${nama} kosong`);
  }
});

test('data/ tidak memuat nilai yang dieksekusi Excel', () => {
  const fs = require('node:fs');
  const path = require('node:path');
  const DATA = path.join(__dirname, '..', 'data');

  // Excel menjalankan isi sel yang diawali karakter ini begitu berkasnya
  // dibuka. Nama wilayah tidak pernah diawali salah satunya, jadi kalau ada,
  // ia datang dari tempat yang tidak seharusnya.
  const berbahaya = /^[=+\-@\t\r]/;

  for (const [nama, header] of Object.entries(csv.HEADERS)) {
    const file = path.join(DATA, nama);
    if (!fs.existsSync(file)) continue;
    const rows = csv.parseStrict(fs.readFileSync(file, 'utf8'), header, nama);
    for (const row of rows) {
      for (const [kolom, nilai] of Object.entries(row)) {
        // Koordinat dan selisih zona waktu memang boleh negatif.
        if (nilai.startsWith('-') && /^-?\d+([.,]\d+)?$/.test(nilai)) continue;
        assert.ok(!berbahaya.test(nilai), `${nama}: ${kolom} = ${JSON.stringify(nilai)}`);
      }
    }
  }
});
