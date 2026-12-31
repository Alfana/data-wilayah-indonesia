'use strict';

/**
 * Data wilayah Indonesia, bekerja sepenuhnya tanpa jaringan.
 *
 * Berkas data dimuat sekali saat pertama dipakai, bukan saat modul ini
 * dimuat. Program yang hanya memerlukan daftar provinsi tidak ikut menanggung
 * biaya membaca 83.762 desa.
 */

const path = require('path');

const DATA = path.join(__dirname, '..', 'data');

/** @type {Record<string, unknown>} */
const singgahan = {};

function muat(nama) {
  if (!(nama in singgahan)) {
    // require() menyinggahkan sendiri, tetapi penanda ini membuat maksudnya
    // jelas dan melindungi dari perubahan perilaku pemuat modul.
    singgahan[nama] = require(path.join(DATA, `${nama}.json`));
  }
  return singgahan[nama];
}

/** Membuang spasi berlebih dan menyamakan huruf untuk pencarian. */
const normalkan = (teks) =>
  String(teks ?? '')
    .toLowerCase()
    .replace(/\s+/g, ' ')
    .trim();

const daftar = (nama) => muat(nama).slice();

/** Seluruh 38 provinsi. */
const provinces = () => daftar('provinces');

/**
 * Kabupaten dan kota. Tanpa argumen, seluruh Indonesia.
 * @param {string} [provinceId] Kode provinsi tanpa titik, misalnya "32".
 */
function regencies(provinceId) {
  const rows = muat('regencies');
  if (provinceId === undefined) return rows.slice();
  return rows.filter((row) => row.province_id === String(provinceId));
}

/**
 * Kecamatan. Tanpa argumen, seluruh Indonesia.
 * @param {string} [regencyId] Kode kabupaten/kota tanpa titik, misalnya "3273".
 */
function districts(regencyId) {
  const rows = muat('districts');
  if (regencyId === undefined) return rows.slice();
  return rows.filter((row) => row.regency_id === String(regencyId));
}

/**
 * Desa dan kelurahan.
 *
 * Berkasnya besar, jadi argumen kecamatan wajib diisi kecuali Anda memang
 * ingin seluruh 83.762 baris sekaligus.
 *
 * @param {string} [districtId] Kode kecamatan tanpa titik, misalnya "327301".
 */
function villages(districtId) {
  const rows = muat('villages');
  if (districtId === undefined) return rows.slice();
  return rows.filter((row) => row.district_id === String(districtId));
}

/**
 * Pulau.
 * @param {{ provinceId?: string, regencyId?: string }} [filter]
 */
function islands(filter = {}) {
  let rows = muat('islands');
  if (filter.provinceId !== undefined)
    rows = rows.filter((row) => row.province_id === String(filter.provinceId));
  if (filter.regencyId !== undefined)
    rows = rows.filter((row) => row.regency_id === String(filter.regencyId));
  return rows.slice();
}

/** Mencari satu wilayah berdasarkan kode tanpa titik, pada tingkat mana pun. */
function find(id) {
  const kunci = String(id);
  const sumber =
    kunci.length === 2
      ? 'provinces'
      : kunci.length === 4
        ? 'regencies'
        : kunci.length === 6
          ? 'districts'
          : kunci.length === 10
            ? 'villages'
            : kunci.length === 9
              ? 'islands'
              : null;
  if (!sumber) return null;
  return muat(sumber).find((row) => row.id === kunci) ?? null;
}

/**
 * Kode pos satu desa atau kelurahan.
 * @returns {string | null} Null bila kode tidak dikenal atau belum tercatat.
 */
function postalCode(villageId) {
  const desa = find(villageId);
  return desa && 'postal_code' in desa ? desa.postal_code : null;
}

/**
 * Mencari wilayah berdasarkan nama.
 *
 * @param {string} query
 * @param {{ levels?: Array<'province'|'regency'|'district'|'village'|'island'>, limit?: number }} [opsi]
 */
function search(query, opsi = {}) {
  const kata = normalkan(query);
  if (kata === '') return [];

  const tingkat = opsi.levels ?? ['province', 'regency', 'district'];
  const batas = opsi.limit ?? 20;
  const sumber = {
    province: 'provinces',
    regency: 'regencies',
    district: 'districts',
    village: 'villages',
    island: 'islands',
  };

  const hasil = [];
  for (const nama of tingkat) {
    const berkas = sumber[nama];
    if (!berkas) continue;
    for (const row of muat(berkas)) {
      const teks = normalkan(row.name);
      if (!teks.includes(kata)) continue;
      hasil.push({
        level: nama,
        row,
        // Cocok di awal nama dianggap lebih relevan daripada cocok di tengah.
        skor: teks.startsWith(kata) ? 0 : 1,
      });
      if (hasil.length > batas * 8) break;
    }
  }

  return hasil
    .sort((a, b) => a.skor - b.skor || a.row.name.localeCompare(b.row.name, 'id'))
    .slice(0, batas)
    .map(({ level, row }) => ({ level, ...row }));
}

/**
 * Satu wilayah berikut nama seluruh induknya, sama bentuknya dengan yang
 * dijawab endpoint rincian api/{level}/{id}.json.
 *
 * Dipakai bila yang Anda punya hanya kode desa dan yang Anda perlukan adalah
 * alamat lengkapnya, tanpa harus memanggil find() empat kali.
 *
 * @param {string} id kode tanpa titik, tingkat mana pun
 * @returns {object | null} Null bila kodenya tidak dikenal.
 */
function detail(id) {
  const row = find(id);
  if (!row) return null;

  const kunci = String(id);
  const induk = (panjang) => (kunci.length > panjang ? find(kunci.slice(0, panjang)) : null);

  // Pulau berkode 9 angka: 2 provinsi, 2 kabupaten/kota, 5 nomor urut. Bagian
  // kabupaten "00" berarti pulau itu tercatat di tingkat provinsi saja.
  if (kunci.length === 9) {
    return {
      ...row,
      province_name: find(kunci.slice(0, 2))?.name ?? null,
      regency_name: row.regency_id ? (find(row.regency_id)?.name ?? null) : null,
    };
  }

  const kecamatan = induk(6);
  const kabupaten = induk(4);
  const provinsi = induk(2);

  return {
    ...row,
    ...(kecamatan ? { district_name: kecamatan.name } : {}),
    ...(kabupaten
      ? {
          regency_id: kabupaten.id,
          regency_code: kabupaten.code,
          regency_name: kabupaten.name,
          regency_type: kabupaten.type,
          regency_type_en: kabupaten.type_en,
        }
      : {}),
    ...(provinsi
      ? {
          province_id: provinsi.id,
          province_code: provinsi.code,
          province_name: provinsi.name,
        }
      : {}),
  };
}

/**
 * Daftar induk sebuah wilayah, dari yang terbesar ke yang terkecil, tanpa
 * wilayah itu sendiri. Kosong untuk provinsi.
 *
 * @param {string} id kode tanpa titik
 * @returns {Array<object>}
 */
function ancestors(id) {
  const kunci = String(id);
  if (!find(kunci)) return [];

  const panjang = kunci.length === 9 ? [2, 4] : [2, 4, 6];
  const hasil = [];
  for (const n of panjang) {
    if (kunci.length <= n) break;
    const potong = kunci.slice(0, n);
    // Pulau tingkat provinsi berkode "00" pada bagian kabupaten/kota.
    if (kunci.length === 9 && n === 4 && potong.slice(2) === '00') continue;
    const row = find(potong);
    if (row) hasil.push(row);
  }
  return hasil;
}

/** Perubahan kode sejak Kepmendagri 2022, untuk memigrasikan data lama. */
function changes(oldCode) {
  const rows = muat('changes');
  if (oldCode === undefined) return rows.slice();
  const kunci = String(oldCode);
  const tanpaTitik = kunci.replace(/\./g, '');
  return rows.find(
    (row) => row.old_code === kunci || String(row.old_code ?? '').replace(/\./g, '') === tanpaTitik
  ) ?? null;
}

/** Versi data, dasar hukum, jumlah baris, dan daftar sumber. */
const meta = () => muat('meta');

module.exports = {
  provinces,
  regencies,
  districts,
  villages,
  islands,
  find,
  detail,
  ancestors,
  postalCode,
  search,
  changes,
  meta,
};
