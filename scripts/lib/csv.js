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
 * @param {string} text isi berkas CSV, baris pertama dianggap header
 * @returns {Array<Record<string, string>>}
 */
function parse(text) {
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

  if (rows.length === 0) return [];
  const header = rows.shift();
  return rows
    .filter((r) => r.some((cell) => cell !== ''))
    .map((r) => Object.fromEntries(header.map((key, idx) => [key, r[idx] ?? ''])));
}

module.exports = { stringify, parse };
