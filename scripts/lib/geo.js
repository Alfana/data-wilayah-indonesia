'use strict';

/** Penyederhanaan garis dan pembulatan koordinat, tanpa dependensi. */

/** Jarak kuadrat sebuah titik ke ruas garis a-b. */
function segmentDistanceSq(p, a, b) {
  let x = a[0];
  let y = a[1];
  let dx = b[0] - x;
  let dy = b[1] - y;

  if (dx !== 0 || dy !== 0) {
    const t = ((p[0] - x) * dx + (p[1] - y) * dy) / (dx * dx + dy * dy);
    if (t > 1) {
      x = b[0];
      y = b[1];
    } else if (t > 0) {
      x += dx * t;
      y += dy * t;
    }
  }

  dx = p[0] - x;
  dy = p[1] - y;
  return dx * dx + dy * dy;
}

/**
 * Douglas–Peucker: membuang titik yang menyimpang kurang dari toleransi dari
 * garis penghubung tetangganya, sehingga bentuknya tetap dikenali dengan titik
 * yang jauh lebih sedikit.
 *
 * Toleransi dihitung dalam derajat. Pada garis khatulistiwa 0,001 derajat
 * kira-kira 111 meter.
 */
function simplify(points, tolerance) {
  if (points.length <= 2) return points.slice();
  const toleranceSq = tolerance * tolerance;
  const keep = new Uint8Array(points.length);
  keep[0] = 1;
  keep[points.length - 1] = 1;

  const stack = [[0, points.length - 1]];
  while (stack.length) {
    const [first, last] = stack.pop();
    let index = -1;
    let maxSq = toleranceSq;
    for (let i = first + 1; i < last; i++) {
      const d = segmentDistanceSq(points[i], points[first], points[last]);
      if (d > maxSq) {
        maxSq = d;
        index = i;
      }
    }
    if (index !== -1) {
      keep[index] = 1;
      stack.push([first, index], [index, last]);
    }
  }

  const out = [];
  for (let i = 0; i < points.length; i++) if (keep[i]) out.push(points[i]);
  return out;
}

/** Membulatkan ke sekian angka di belakang koma, membuang nol yang tak perlu. */
const round = (value, digits) => Number(value.toFixed(digits));

/**
 * Mengubah satu cincin: [lintang, bujur] menjadi [bujur, lintang] sesuai
 * GeoJSON, disederhanakan, lalu dibulatkan.
 *
 * Cincin GeoJSON harus tertutup, jadi titik awal diulang di akhir bila
 * penyederhanaan sempat memutusnya.
 */
function ringToGeoJson(ring, tolerance, digits) {
  const swapped = ring.map(([lat, lng]) => [lng, lat]);
  let simplified = tolerance > 0 ? simplify(swapped, tolerance) : swapped;
  if (simplified.length < 4) return null; // Terlalu kecil untuk jadi poligon sah.

  simplified = simplified.map(([lng, lat]) => [round(lng, digits), round(lat, digits)]);

  const first = simplified[0];
  const last = simplified[simplified.length - 1];
  if (first[0] !== last[0] || first[1] !== last[1]) simplified.push([first[0], first[1]]);
  if (simplified.length < 4) return null;

  return simplified;
}

/**
 * Mengubah nilai kolom `path` data hulu menjadi geometri GeoJSON.
 *
 * Bentuk aslinya array poligon, tiap poligon array cincin, tiap cincin array
 * titik [lintang, bujur].
 */
function pathToGeometry(path, { tolerance = 0, digits = 5 } = {}) {
  if (!Array.isArray(path) || path.length === 0) return null;

  // Data hulu memakai dua bentuk. Sebagian berupa MultiPolygon bersarang empat
  // tingkat, sebagian hanya satu poligon bersarang tiga tingkat. Keduanya
  // disamakan dulu menjadi MultiPolygon.
  const depth = (value) => (Array.isArray(value) ? 1 + depth(value[0]) : 0);
  const tingkat = depth(path);
  let multi;
  if (tingkat === 4) multi = path;
  else if (tingkat === 3) multi = [path];
  else if (tingkat === 2) multi = [[path]];
  else return null;

  const polygons = [];
  for (const polygon of multi) {
    const rings = [];
    for (const ring of polygon) {
      const converted = ringToGeoJson(ring, tolerance, digits);
      if (converted) rings.push(converted);
    }
    // Cincin pertama adalah batas luar. Bila ia hilang karena terlalu kecil,
    // lubang di dalamnya tidak punya arti lagi.
    if (rings.length) polygons.push(rings);
  }
  if (!polygons.length) return null;
  return { type: 'MultiPolygon', coordinates: polygons };
}

/** Menghitung jumlah titik dalam satu geometri, untuk laporan. */
function countPoints(geometry) {
  if (!geometry) return 0;
  let total = 0;
  for (const polygon of geometry.coordinates)
    for (const ring of polygon) total += ring.length;
  return total;
}

module.exports = { simplify, pathToGeometry, countPoints };
