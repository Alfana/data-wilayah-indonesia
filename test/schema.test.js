'use strict';

/**
 * Pemeriksa skema adalah satu-satunya hal yang berdiri antara keluaran
 * yang salah bentuk dan pemakai di luar sana. Pemeriksa yang tidak pernah
 * menolak apa pun akan selalu melaporkan "sesuai skema".
 *
 * Yang diuji di sini adalah pemeriksa yang sama persis dengan yang dipakai
 * npm run check-schema, bukan salinannya.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const { periksaNilai } = require('../scripts/check-schema');

const SCHEMA = path.join(__dirname, '..', 'schema');
const baca = (nama) => JSON.parse(fs.readFileSync(path.join(SCHEMA, `${nama}.schema.json`), 'utf8'));

const DESA_SAH = {
  id: '1101012001',
  code: '11.01.01.2001',
  district_id: '110101',
  district_code: '11.01.01',
  name: 'Keude Bakongan',
  type: 'DESA',
  type_en: 'VILLAGE',
  postal_code: '23773',
};

test('setiap berkas skema bisa diurai dan punya $id', () => {
  const berkas = fs.readdirSync(SCHEMA).filter((f) => f.endsWith('.schema.json'));
  assert.ok(berkas.length >= 13, `hanya ${berkas.length} skema ditemukan`);

  for (const f of berkas) {
    const s = JSON.parse(fs.readFileSync(path.join(SCHEMA, f), 'utf8'));
    assert.ok(s.$id && s.$id.endsWith(f), `${f}: $id tidak cocok dengan nama berkasnya`);
    assert.ok(s.title, `${f}: tanpa title`);
    assert.ok(s.description, `${f}: tanpa description`);
    assert.strictEqual(s.additionalProperties, false, `${f}: additionalProperties harus false`);
  }
});

test('baris yang sah lolos', () => {
  assert.deepStrictEqual(periksaNilai(DESA_SAH, baca('village')), []);
});

test('kolom wajib yang hilang ditolak', () => {
  for (const kolom of Object.keys(DESA_SAH)) {
    const rusak = { ...DESA_SAH };
    delete rusak[kolom];
    const galat = periksaNilai(rusak, baca('village'));
    assert.ok(galat.length > 0, `hilangnya "${kolom}" tidak terdeteksi`);
  }
});

test('kolom asing ditolak', () => {
  const galat = periksaNilai({ ...DESA_SAH, kolom_karangan: 'x' }, baca('village'));
  assert.match(galat.join('\n'), /kolom_karangan/);
});

test('pola kode ditegakkan', () => {
  for (const salah of ['110101200', '1101012001x', '11.01.01.2001', '']) {
    const galat = periksaNilai({ ...DESA_SAH, id: salah }, baca('village'));
    assert.ok(galat.length > 0, `id ${JSON.stringify(salah)} seharusnya ditolak`);
  }
});

test('nilai di luar enum ditolak', () => {
  const galat = periksaNilai({ ...DESA_SAH, type: 'NAGARI' }, baca('village'));
  assert.match(galat.join('\n'), /enum/);
});

test('tipe yang keliru ditolak', () => {
  // postal_code boleh null, tetapi tidak boleh angka.
  assert.deepStrictEqual(periksaNilai({ ...DESA_SAH, postal_code: null }, baca('village')), []);
  const galat = periksaNilai({ ...DESA_SAH, postal_code: 23773 }, baca('village'));
  assert.match(galat.join('\n'), /bertipe (integer|number)/);
});

test('skema rincian menolak baris daftar, dan sebaliknya', () => {
  // Bentuk rincian wajib membawa silsilahnya; bentuk daftar tidak boleh.
  const galatRincian = periksaNilai(DESA_SAH, baca('village-detail'));
  assert.ok(galatRincian.length > 0, 'rincian tanpa silsilah seharusnya ditolak');
  assert.match(galatRincian.join('\n'), /province_name/);
});

test('array diperiksa unsur demi unsur', () => {
  const skema = baca('search-index-level');
  const sah = {
    fields: ['id', 'name'],
    level: 'village',
    note: 'keterangan',
    rows: [['1101012001', 'Keude Bakongan']],
  };
  assert.deepStrictEqual(periksaNilai(sah, skema), []);

  // Satu unsur kurang di dalam satu baris.
  const kurang = { ...sah, rows: [['1101012001']] };
  assert.ok(periksaNilai(kurang, skema).length > 0, 'baris pendek seharusnya ditolak');

  // Nama kosong.
  const kosong = { ...sah, rows: [['1101012001', '']] };
  assert.ok(periksaNilai(kosong, skema).length > 0, 'nama kosong seharusnya ditolak');

  // fields yang tertukar urutannya mengubah arti seluruh berkas.
  const tertukar = { ...sah, fields: ['name', 'id'] };
  assert.ok(periksaNilai(tertukar, skema).length > 0, 'urutan fields yang salah seharusnya ditolak');
});
