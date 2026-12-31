'use strict';

/**
 * Padanan bahasa adalah satu-satunya tempat nilai resmi diterjemahkan.
 * Kalau ia diam-diam mengembalikan undefined untuk nilai yang tidak
 * dikenalnya, field _en akan terbit kosong tanpa ada yang menggagalkan
 * build. Pengujian ini menjaga agar kegagalannya selalu berisik.
 */

const test = require('node:test');
const assert = require('node:assert');
const i18n = require('../scripts/lib/i18n');

test('translate memetakan setiap nilai resmi', () => {
  assert.strictEqual(i18n.translate(i18n.REGENCY_TYPE, 'KABUPATEN'), 'REGENCY');
  assert.strictEqual(i18n.translate(i18n.REGENCY_TYPE, 'KOTA'), 'CITY');
  assert.strictEqual(i18n.translate(i18n.VILLAGE_TYPE, 'DESA'), 'VILLAGE');
  assert.strictEqual(i18n.translate(i18n.VILLAGE_TYPE, 'KELURAHAN'), 'URBAN_VILLAGE');
  assert.strictEqual(i18n.translate(i18n.ISLAND_STATUS, 'BERPENGHUNI'), 'INHABITED');
  assert.strictEqual(i18n.translate(i18n.ISLAND_STATUS, 'TIDAK BERPENGHUNI'), 'UNINHABITED');
});

test('translate mengembalikan null untuk nilai yang memang kosong', () => {
  // Status pulau boleh tidak tercatat; itu bukan kekeliruan data.
  for (const kosong of ['', null, undefined]) {
    assert.strictEqual(i18n.translate(i18n.ISLAND_STATUS, kosong), null);
  }
});

test('translate melempar untuk nilai yang tidak dikenal', () => {
  assert.throws(
    () => i18n.translate(i18n.REGENCY_TYPE, 'KOTAMADYA'),
    /KOTAMADYA/,
    'nilai asing harus menggagalkan build, bukan terbit sebagai undefined'
  );
  assert.throws(() => i18n.translate(i18n.VILLAGE_TYPE, 'NAGARI'), /NAGARI/);
});

test('translate tidak terkecoh properti bawaan Object', () => {
  // Tanpa penjagaan, 'constructor' atau 'toString' akan ditemukan pada
  // rantai prototipe dan lolos sebagai padanan yang sah.
  for (const curang of ['constructor', 'toString', '__proto__', 'hasOwnProperty']) {
    assert.throws(
      () => i18n.translate(i18n.REGENCY_TYPE, curang),
      new RegExp(curang.replace(/[.*+?^${}()|[\]\\]/g, '\\$&')),
      `"${curang}" tidak boleh lolos sebagai padanan`
    );
  }
});

test('setiap kode alasan punya kalimat dalam dua bahasa', () => {
  const kode = Object.keys(i18n.NOTE);
  assert.ok(kode.length > 0, 'daftar kode alasan tidak boleh kosong');

  for (const k of kode) {
    const id = i18n.noteText(k, 'id');
    const en = i18n.noteText(k, 'en');
    assert.ok(id && id.length > 10, `${k}: kalimat Indonesia terlalu pendek`);
    assert.ok(en && en.length > 10, `${k}: kalimat Inggris terlalu pendek`);
    assert.notStrictEqual(id, en, `${k}: kedua bahasa tidak boleh identik`);
    // Kalimat ikut masuk CSV. Awalan rumus di sini akan lolos ke berkas
    // yang dibuka orang dengan Excel.
    assert.ok(!/^[=+\-@\t\r]/.test(id), `${k}: kalimat Indonesia diawali karakter rumus`);
    assert.ok(!/^[=+\-@\t\r]/.test(en), `${k}: kalimat Inggris diawali karakter rumus`);
  }
});

test('noteText mengembalikan string kosong bila tidak ada alasan', () => {
  assert.strictEqual(i18n.noteText('', 'id'), '');
  assert.strictEqual(i18n.noteText('', 'en'), '');
});

test('noteText melempar untuk kode yang tidak dikenal', () => {
  assert.throws(() => i18n.noteText('alasan_karangan', 'id'), /alasan_karangan/);
});
