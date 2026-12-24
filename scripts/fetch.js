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

/**
 * Berkas sumber beserta repositori asalnya. Semuanya berlisensi MIT dan
 * dirawat oleh cahyadsn.
 */
const FILES = {
  'wilayah.sql': 'cahyadsn/wilayah/master/db/wilayah.sql',
  'wilayah_level_1_2.sql': 'cahyadsn/wilayah/master/db/wilayah_level_1_2.sql',
  'wilayah_pulau.sql': 'cahyadsn/wilayah/master/db/wilayah_pulau.sql',
  'wilayah_kodepos.sql': 'cahyadsn/wilayah_kodepos/master/db/wilayah_kodepos.sql',
  'wilayah_2022.sql': 'cahyadsn/wilayah/master/db/archive/wilayah_2022.sql',
};

const BASE = 'https://raw.githubusercontent.com/';

const CACHE = path.join(__dirname, '..', '.cache');

async function download(name) {
  const url = BASE + FILES[name];
  process.stdout.write(`Mengunduh ${name} ... `);
  const res = await fetch(url);
  if (!res.ok) throw new Error(`${url} menjawab HTTP ${res.status}`);
  const buf = Buffer.from(await res.arrayBuffer());
  fs.writeFileSync(path.join(CACHE, name), buf);
  console.log(`${(buf.length / 1024 / 1024).toFixed(2)} MB`);
}

async function main() {
  fs.mkdirSync(CACHE, { recursive: true });
  for (const name of Object.keys(FILES)) await download(name);
  console.log('\nSelesai. Lanjutkan dengan "npm run import".');
}

main().catch((err) => {
  console.error(`\nGagal: ${err.message}`);
  process.exit(1);
});
