'use strict';

/**
 * Versi disebut di beberapa tempat sekaligus, dan satu-satunya yang dilihat
 * pemakai adalah yang terbit di api/meta.json. Kalau ketiganya berselisih,
 * seseorang akan memasang paket 1.1.0 yang isinya data 1.2.0 tanpa ada yang
 * memberi tahu. Pengujian ini menolak keadaan itu.
 *
 * composer.json sengaja tidak memuat version: Packagist membacanya dari tag
 * git, dan mencantumkannya di berkas hanya menciptakan tempat keempat yang
 * bisa tertinggal.
 */

const test = require('node:test');
const assert = require('node:assert');
const fs = require('node:fs');
const path = require('node:path');

const ROOT = path.join(__dirname, '..');
const baca = (p) => JSON.parse(fs.readFileSync(path.join(ROOT, p), 'utf8'));

const SEMVER = /^\d+\.\d+\.\d+(-[0-9A-Za-z.-]+)?$/;

test('versi repositori berbentuk semver', () => {
  const v = baca('package.json').version;
  assert.match(v, SEMVER, `versi "${v}" bukan semver`);
});

test('paket npm memakai versi yang sama dengan repositori', () => {
  assert.strictEqual(
    baca('packages/npm/package.json').version,
    baca('package.json').version,
    'packages/npm/package.json tertinggal dari package.json'
  );
});

test('composer.json tidak mencantumkan version sendiri', () => {
  assert.ok(
    !('version' in baca('packages/php/composer.json')),
    'Packagist membaca versi dari tag git; mencantumkannya di sini menciptakan tempat yang bisa tertinggal'
  );
});

test('meta.json yang terbit memakai versi yang sama', { skip: fs.existsSync(path.join(ROOT, 'dist', 'api', 'meta.json')) ? false : 'dist/ belum ada' }, () => {
  assert.strictEqual(
    baca('dist/api/meta.json').version,
    baca('package.json').version,
    'jalankan "npm run build" setelah menaikkan versi'
  );
});

test('setiap versi yang dirilis tercatat di CHANGELOG', () => {
  const changelog = fs.readFileSync(path.join(ROOT, 'CHANGELOG.md'), 'utf8');
  const v = baca('package.json').version;
  assert.ok(
    changelog.includes(`## [${v}]`),
    `CHANGELOG.md tidak memuat bagian untuk versi ${v}`
  );
});
