'use strict';

/**
 * Menyalin data paket npm ke paket Composer.
 *
 * Jalankan: npm run pack:php  (atau npm run pack untuk keduanya)
 *
 * Keduanya memakai berkas JSON yang sama persis, dibangkitkan sekali oleh
 * scripts/pack-npm.js, supaya paket npm dan paket Composer tidak mungkin
 * berbeda isinya.
 */

const fs = require('fs');
const path = require('path');

const ROOT = path.join(__dirname, '..');
const SOURCE = path.join(ROOT, 'packages', 'npm', 'data');
const TARGET = path.join(ROOT, 'packages', 'php', 'data');

function main() {
  if (!fs.existsSync(SOURCE)) {
    throw new Error('packages/npm/data belum ada. Jalankan "npm run pack:npm" lebih dulu.');
  }

  fs.mkdirSync(TARGET, { recursive: true });

  let total = 0;
  for (const nama of fs.readdirSync(SOURCE)) {
    if (!nama.endsWith('.json')) continue;
    const dari = path.join(SOURCE, nama);
    const ke = path.join(TARGET, nama);
    fs.copyFileSync(dari, ke);
    const ukuran = fs.statSync(ke).size;
    total += ukuran;
    console.log(`  ${nama.padEnd(16)} ${(ukuran / 1024 / 1024).toFixed(2)} MB`);
  }

  fs.copyFileSync(path.join(ROOT, 'LICENSE'), path.join(ROOT, 'packages', 'php', 'LICENSE'));

  console.log(`\n  total ${(total / 1024 / 1024).toFixed(2)} MB`);
  console.log('\nSelesai.');
}

main();
