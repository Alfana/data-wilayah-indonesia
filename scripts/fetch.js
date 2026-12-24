'use strict';

/**
 * Mengunduh dump SQL kode wilayah dari sumber hulu ke folder .cache/.
 *
 * Jalankan: npm run fetch
 *
 * Sumber: https://github.com/cahyadsn/wilayah (MIT License), yang merawat data
 * sesuai Keputusan Menteri Dalam Negeri tentang kode dan data wilayah
 * administrasi pemerintahan. Lihat NOTICE untuk keterangan hak cipta.
 */

const fs = require('fs');
const path = require('path');

const BASE = 'https://raw.githubusercontent.com/cahyadsn/wilayah/master/db/';
const FILES = ['wilayah.sql', 'wilayah_level_1_2.sql'];

const CACHE = path.join(__dirname, '..', '.cache');

async function download(name) {
  const url = BASE + name;
  process.stdout.write(`Mengunduh ${name} ... `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} menjawab HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(path.join(CACHE, name), buf);
  console.log(`${(buf.length / 1024 / 1024).toFixed(2)} MB`);
}

async function main() {
  fs.mkdirSync(CACHE, { recursive: true });
  for (const name of FILES) await download(name);
  console.log('\nSelesai. Lanjutkan dengan "npm run import".');
}

main().catch((err) => {
  console.error(`\nGagal: ${err.message}`);
  process.exit(1);
});
