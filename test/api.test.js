'use strict';

/**
 * Memeriksa keluaran yang sudah dibangkitkan di dist/: bukan hanya
 * bentuknya — itu tugas check-schema — melainkan apakah isinya saling
 * cocok. Silsilah pada endpoint rincian harus menunjuk wilayah yang
 * benar-benar sama dengan yang tersirat dari kodenya.
 *
 * Dilewati bila dist/ belum dibangkitkan, supaya "npm test" tetap bisa
 * dijalankan di salinan yang baru di-clone.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const DIST = path.join(__dirname, '..', 'dist');
const ada = fs.existsSync(path.join(DIST, 'api', 'provinces.json'));
const baca = (p) => JSON.parse(fs.readFileSync(path.join(DIST, p), 'utf8'));

test('dist/ sudah dibangkitkan', { skip: ada ? false : 'jalankan "npm run build" lebih dulu' }, () => {
  assert.ok(ada);
});

const bila = { skip: ada ? false : 'dist/ belum ada' };

test('silsilah pada rincian desa cocok dengan kodenya', bila, () => {
  // Contoh yang sengaja dipilih: satu di Aceh, satu di Jawa Barat, dan satu
  // kelurahan, supaya kedua nilai type ikut terlewati.
  for (const id of ['1101012001', '3273011001']) {
    const v = baca(`api/village/${id}.json`);

    assert.strictEqual(v.district_id, id.slice(0, 6), `${id}: district_id`);
    assert.strictEqual(v.regency_id, id.slice(0, 4), `${id}: regency_id`);
    assert.strictEqual(v.province_id, id.slice(0, 2), `${id}: province_id`);

    // Nama induk harus sama dengan yang diberikan endpoint induknya sendiri.
    assert.strictEqual(v.district_name, baca(`api/district/${v.district_id}.json`).name);
    assert.strictEqual(v.regency_name, baca(`api/regency/${v.regency_id}.json`).name);
    assert.strictEqual(v.province_name, baca(`api/province/${v.province_id}.json`).name);
  }
});

test('daftar tetap ringan: tanpa silsilah', bila, () => {
  const daftar = baca('api/villages/110101.json');
  assert.ok(daftar.length > 0);
  for (const kolom of ['province_name', 'regency_name', 'district_name']) {
    assert.ok(!(kolom in daftar[0]), `daftar tidak boleh membawa ${kolom}`);
  }
});

test('jumlah anak pada rincian cocok dengan panjang daftarnya', bila, () => {
  const p = baca('api/province/32.json');
  assert.strictEqual(p.regencies_count, baca('api/regencies/32.json').length);

  const r = baca('api/regency/3273.json');
  assert.strictEqual(r.districts_count, baca('api/districts/3273.json').length);

  const d = baca('api/district/327301.json');
  assert.strictEqual(d.villages_count, baca('api/villages/327301.json').length);
});

test('indeks desa per provinsi menjumlah menjadi indeks nasional', bila, () => {
  const nasional = baca('api/search-index/villages.json');
  const provinsi = baca('api/provinces.json');

  let total = 0;
  for (const p of provinsi) {
    const berkas = baca(`api/search-index/villages/${p.id}.json`);
    assert.strictEqual(berkas.province_id, p.id);
    assert.ok(berkas.rows.length > 0, `${p.name} tanpa desa`);
    // Setiap id di berkas provinsi harus benar-benar milik provinsi itu.
    assert.ok(
      berkas.rows.every((r) => r[0].startsWith(p.id)),
      `${p.name}: ada id yang bukan miliknya`
    );
    total += berkas.rows.length;
  }

  assert.strictEqual(total, nasional.rows.length, 'jumlah per provinsi tidak genap');
  assert.strictEqual(nasional.rows.length, baca('download/villages.json').length);
});

test('setiap id dalam indeks benar-benar bisa diambil', bila, () => {
  const idx = baca('api/search-index/villages/11.json');
  for (const [id, nama] of [idx.rows[0], idx.rows[idx.rows.length - 1]]) {
    const v = baca(`api/village/${id}.json`);
    assert.strictEqual(v.name, nama, `${id}: nama di indeks berbeda dengan rinciannya`);
  }
});

test('pulau tingkat provinsi tidak mengarang nama kabupaten', bila, () => {
  const pulau = baca('api/islands.json');
  const tingkatProvinsi = pulau.find((p) => p.regency_id === null);
  assert.ok(tingkatProvinsi, 'tidak ada pulau tingkat provinsi untuk diuji');

  const rinci = baca(`api/island/${tingkatProvinsi.id}.json`);
  assert.strictEqual(rinci.regency_name, null);
  assert.ok(rinci.province_name, 'nama provinsi tetap harus ada');
});

test('meta mencocoki jumlah baris yang benar-benar terbit', bila, () => {
  const meta = baca('api/meta.json');
  assert.strictEqual(meta.counts.provinces, baca('api/provinces.json').length);
  assert.strictEqual(meta.counts.regencies, baca('api/regencies.json').length);
  assert.strictEqual(meta.counts.districts, baca('api/districts.json').length);
  assert.strictEqual(meta.counts.villages, baca('download/villages.json').length);
  assert.strictEqual(meta.counts.islands, baca('api/islands.json').length);
  assert.strictEqual(
    meta.counts.regencies_kabupaten + meta.counts.regencies_kota,
    meta.counts.regencies
  );
  assert.strictEqual(meta.counts.villages_desa + meta.counts.villages_kelurahan, meta.counts.villages);
});
