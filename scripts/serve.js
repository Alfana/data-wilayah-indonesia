'use strict';

/**
 * Peladen berkas statis untuk mencoba hasil build di komputer sendiri.
 *
 * Jalankan: npm run serve        (lalu buka http://localhost:8080)
 *           npm run serve -- 3000
 *
 * Hanya untuk pengembangan. Jangan dipakai di produksi.
 */

const http = require('http');
const fs = require('fs');
const path = require('path');

const DIST = path.join(__dirname, '..', 'dist');
const port = Number(process.argv[2]) || 8080;

const TYPES = {
  '.html': 'text/html; charset=utf-8',
  '.json': 'application/json; charset=utf-8',
  '.geojson': 'application/geo+json; charset=utf-8',
  '.yaml': 'application/yaml; charset=utf-8',
  '.csv': 'text/csv; charset=utf-8',
  '.sql': 'text/plain; charset=utf-8',
  '.js': 'text/javascript; charset=utf-8',
  '.css': 'text/css; charset=utf-8',
  '.svg': 'image/svg+xml',
};

const server = http.createServer((req, res) => {
  const url = decodeURIComponent(req.url.split('?')[0]);

  // Menolak jalur yang keluar dari dist/.
  const target = path.join(DIST, path.normalize(url).replace(/^(\.\.[/\\])+/, ''));
  if (!target.startsWith(DIST)) {
    res.writeHead(403).end('Forbidden');
    return;
  }

  let file = target;
  if (fs.existsSync(file) && fs.statSync(file).isDirectory())
    file = path.join(file, 'index.html');

  if (!fs.existsSync(file)) {
    res.writeHead(404, { 'content-type': 'application/json; charset=utf-8' });
    res.end(JSON.stringify({ error: 'Not Found', path: url }));
    return;
  }

  res.writeHead(200, {
    'content-type': TYPES[path.extname(file)] ?? 'application/octet-stream',
    'access-control-allow-origin': '*',
    'cache-control': 'no-cache',
  });
  fs.createReadStream(file).pipe(res);
});

server.listen(port, () => {
  if (!fs.existsSync(DIST)) {
    console.error('Folder dist/ belum ada. Jalankan "npm run build" lebih dulu.');
    process.exit(1);
  }
  console.log(`Menyajikan dist/ di http://localhost:${port}`);
  console.log('Tekan Ctrl+C untuk berhenti.');
});
