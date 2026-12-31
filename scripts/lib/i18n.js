'use strict';

/**
 * Padanan bahasa Inggris untuk istilah yang nilainya berbahasa Indonesia.
 *
 * Nilai aslinya tidak diubah. `KABUPATEN`, `KOTA`, `DESA`, dan `KELURAHAN`
 * adalah istilah administratif resmi dari Kepmendagri, bukan sekadar kata
 * Indonesia, dan diterjemahkan akan memutus kaitannya dengan dokumen sumber.
 * Padanan di sini disediakan berdampingan, lewat field `*_en`, supaya pengguna
 * di luar Indonesia tetap bisa membaca datanya tanpa kehilangan istilah resmi.
 *
 * Padanan ini mengikuti istilah yang lazim dipakai BPS dan terbitan resmi
 * berbahasa Inggris. Semuanya pendekatan, bukan padanan hukum: "regency" dan
 * "urban village" tidak punya arti yang sama persis di negara lain.
 */

/** Jenis kabupaten/kota. */
const REGENCY_TYPE = {
  KABUPATEN: 'REGENCY',
  KOTA: 'CITY',
};

/** Jenis desa/kelurahan. */
const VILLAGE_TYPE = {
  DESA: 'VILLAGE',
  KELURAHAN: 'URBAN_VILLAGE',
};

/** Status hunian pulau. */
const ISLAND_STATUS = {
  BERPENGHUNI: 'INHABITED',
  'TIDAK BERPENGHUNI': 'UNINHABITED',
};

/**
 * Alasan pemetaan kode 2022 ke kode yang berlaku sekarang.
 *
 * Kolom `note` pada data/changes.csv dulu berisi kalimat bebas berbahasa
 * Indonesia, yang tidak bisa diandalkan oleh program maupun diterjemahkan
 * dengan rapi. Sekarang setiap alasan punya kode tetap di `note_code`, dan
 * kalimatnya diturunkan dari kode itu dalam dua bahasa.
 */
const NOTE = {
  matched_by_name_same_parent: {
    id: 'dicocokkan lewat nama di bawah induk yang sama, bukan lewat kode',
    en: 'matched by name under the same parent, not by code',
  },
  matched_by_unique_name_nationwide: {
    id: 'pindah induk; dicocokkan lewat nama yang unik di seluruh Indonesia pada tingkat ini',
    en: 'parent changed; matched by a name that is unique nationwide at this level',
  },
  ambiguous_successors: {
    id: 'lebih dari satu calon penerus bernama sama, tidak dipastikan',
    en: 'more than one candidate successor shares the name, left undecided',
  },
};

/** Teks alasan dalam bahasa yang diminta; string kosong bila tanpa alasan. */
function noteText(code, lang) {
  if (!code) return '';
  const entry = NOTE[code];
  if (!entry) throw new Error(`Kode alasan tidak dikenal: ${code}`);
  return entry[lang];
}

/** Padanan Inggris, atau null bila nilainya kosong. */
function translate(map, value) {
  if (value === undefined || value === null || value === '') return null;
  const hasil = map[value];
  if (hasil === undefined) throw new Error(`Nilai tanpa padanan Inggris: ${value}`);
  return hasil;
}

module.exports = {
  REGENCY_TYPE,
  VILLAGE_TYPE,
  ISLAND_STATUS,
  NOTE,
  noteText,
  translate,
};
