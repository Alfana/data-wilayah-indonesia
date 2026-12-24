'use strict';

/**
 * Pembaca dump SQL sederhana.
 *
 * Dump dari sumber data wilayah hanya memakai pernyataan INSERT dengan
 * daftar VALUES berbentuk tuple. Modul ini membaca tuple itu menjadi array
 * nilai JavaScript tanpa memerlukan mesin basis data.
 */

/**
 * Membaca satu berkas dump dan mengembalikan setiap tuple VALUES sebagai array.
 *
 * Nilai NULL menjadi null, angka menjadi number, selebihnya menjadi string.
 * Tanda kutip tunggal yang di-escape (\' dan '') dikembalikan apa adanya.
 *
 * @param {string} text isi berkas SQL
 * @returns {Array<Array<string|number|null>>}
 */
function readTuples(text) {
  const rows = [];
  let i = 0;
  const n = text.length;

  while (i < n) {
    // Lompat ke awal tuple berikutnya. Tuple selalu dimulai dengan "(" yang
    // berada di awal baris atau tepat setelah "VALUES".
    const open = findTupleStart(text, i);
    if (open === -1) break;

    const parsed = readTuple(text, open);
    if (parsed === null) {
      i = open + 1;
      continue;
    }
    rows.push(parsed.values);
    i = parsed.end;
  }

  return rows;
}

function findTupleStart(text, from) {
  for (let i = from; i < text.length; i++) {
    if (text[i] !== '(') continue;
    // Awal baris?
    let j = i - 1;
    while (j >= 0 && (text[j] === ' ' || text[j] === '\t')) j--;
    if (j < 0 || text[j] === '\n' || text[j] === '\r') return i;
    // Tepat setelah VALUES?
    const before = text.slice(Math.max(0, j - 6), j + 1).toUpperCase();
    if (before.endsWith('VALUES')) return i;
  }
  return -1;
}

function readTuple(text, open) {
  const values = [];
  let i = open + 1;
  let current = '';
  let inString = false;
  let sawString = false;

  while (i < text.length) {
    const ch = text[i];

    if (inString) {
      if (ch === '\\') {
        current += text[i + 1] ?? '';
        i += 2;
        continue;
      }
      if (ch === "'") {
        if (text[i + 1] === "'") {
          current += "'";
          i += 2;
          continue;
        }
        inString = false;
        i++;
        continue;
      }
      current += ch;
      i++;
      continue;
    }

    if (ch === "'") {
      inString = true;
      sawString = true;
      i++;
      continue;
    }

    if (ch === ',' || ch === ')') {
      values.push(normalise(current, sawString));
      current = '';
      sawString = false;
      i++;
      if (ch === ')') return { values, end: i };
      continue;
    }

    current += ch;
    i++;
  }

  return null; // tuple tidak tertutup, dump rusak
}

function normalise(raw, sawString) {
  if (sawString) return raw;
  const trimmed = raw.trim();
  if (trimmed === '') return null;
  if (trimmed.toUpperCase() === 'NULL') return null;
  const num = Number(trimmed);
  return Number.isNaN(num) ? trimmed : num;
}

module.exports = { readTuples };
