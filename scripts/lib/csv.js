'use strict';

/** Pembaca dan penulis CSV (RFC 4180) tanpa dependensi. */

/**
 * Menulis CSV sesuai RFC 4180 apa adanya.
 *
 * Penulis ini sengaja tidak menambahkan apostrof pengaman di depan sel yang
 * diawali `=`, `+`, `-`, atau `@`, karena tambahan itu akan ikut terbaca oleh
 * program yang mengolah CSV ini sebagai data dan merusak namanya. Pencegahan
 * rumus lembar sebar dilakukan di `scripts/validate.js`, yang menolak nilai
 * semacam itu sebelum sempat ditulis, dan berjalan juga di CI.
 *
 * @param {string[]} header
 * @param {Array<Array<string|number|null>>} rows
 * @returns {string} CSV dengan akhir baris LF dan header di baris pertama
 */
function stringify(header, rows) {
  const lines = [header.map(escape).join(',')];
  for (const row of rows) lines.push(row.map(escape).join(','));
  return lines.join('\n') + '\n';
}

function escape(value) {
  if (value === null || value === undefined) return '';
  const text = String(value);
  if (/[",\n\r]/.test(text)) return '"' + text.replace(/"/g, '""') + '"';
  return text;
}

/**
 * Membaca CSV menjadi array baris mentah, termasuk baris header.
 *
 * @param {string} text
 * @returns {string[][]}
 */
function parseRows(text) {
  const rows = [];
  let field = '';
  let row = [];
  let inQuotes = false;

  for (let i = 0; i < text.length; i++) {
    const ch = text[i];

    if (inQuotes) {
      if (ch === '"') {
        if (text[i + 1] === '"') {
          field += '"';
          i++;
        } else {
          inQuotes = false;
        }
      } else {
        field += ch;
      }
      continue;
    }

    if (ch === '"') {
      inQuotes = true;
    } else if (ch === ',') {
      row.push(field);
      field = '';
    } else if (ch === '\n') {
      row.push(field);
      rows.push(row);
      row = [];
      field = '';
    } else if (ch !== '\r') {
      field += ch;
    }
  }

  if (field !== '' || row.length > 0) {
    row.push(field);
    rows.push(row);
  }

  return rows.filter((r) => r.some((cell) => cell !== ''));
}

/**
 * @param {string} text isi berkas CSV, baris pertama dianggap header
 * @returns {Array<Record<string, string>>}
 */
function parse(text) {
  const rows = parseRows(text);
  if (rows.length === 0) return [];
  const header = rows.shift();
  return rows.map((r) => Object.fromEntries(header.map((key, idx) => [key, r[idx] ?? ''])));
}

/**
 * Seperti parse(), tetapi menolak berkas yang bentuknya tidak persis seperti
 * yang diharapkan.
 *
 * Pembaca yang memaafkan membuka celah: baris dengan jumlah kolom keliru akan
 * terbaca dengan nilai bergeser atau kosong, lolos pemeriksaan, lalu tetap
 * terbit apa adanya. Di sini bentuknya ditegakkan supaya yang diperiksa dan
 * yang diterbitkan benar-benar sama.
 *
 * @param {string} text
 * @param {string[]} expectedHeader urutan kolom yang diwajibkan
 * @param {string} label nama berkas, untuk pesan kesalahan
 * @returns {Array<Record<string, string>>}
 */
function parseStrict(text, expectedHeader, label) {
  const rows = parseRows(text);
  if (rows.length === 0) throw new Error(`${label}: berkas kosong`);

  const header = rows.shift();
  if (header.join(',') !== expectedHeader.join(',')) {
    throw new Error(
      `${label}: header "${header.join(',')}" tidak sesuai, seharusnya "${expectedHeader.join(',')}"`
    );
  }

  return rows.map((row, index) => {
    if (row.length !== expectedHeader.length) {
      throw new Error(
        `${label}: baris ${index + 2} punya ${row.length} kolom, seharusnya ${expectedHeader.length}`
      );
    }
    return Object.fromEntries(expectedHeader.map((key, i) => [key, row[i]]));
  });
}

/** Susunan kolom resmi setiap berkas di folder data/. */
const HEADERS = {
  'provinces.csv': ['code', 'id', 'name'],
  'regencies.csv': ['code', 'id', 'province_code', 'province_id', 'name', 'type'],
  'districts.csv': ['code', 'id', 'regency_code', 'regency_id', 'name'],
  'villages.csv': ['code', 'id', 'district_code', 'district_id', 'name', 'type', 'postal_code'],
  'islands.csv': [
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
  'changes.csv': [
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
  'meta.csv': [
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
};

module.exports = { stringify, parse, parseRows, parseStrict, HEADERS };
