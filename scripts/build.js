'use strict';

/**
 * Membangun API statis dan berkas unduhan dari CSV di folder data/.
 *
 * Jalankan: npm run build
 *
 * Hasilnya di folder dist/, siap disajikan apa adanya oleh GitHub Pages,
 * Netlify, Cloudflare Pages, nginx, atau server berkas statis mana pun.
 */

const fs = require('fs');
const path = require('path');
const csv = require('./lib/csv');
const i18n = require('./lib/i18n');

const ROOT = path.join(__dirname, '..');
const DATA = path.join(ROOT, 'data');
const DIST = path.join(ROOT, 'dist');
const API = path.join(DIST, 'api');
const DOWNLOAD = path.join(DIST, 'download');

const pkg = require(path.join(ROOT, 'package.json'));
const sources = require(path.join(ROOT, 'data', 'sources.json'));

function readCsv(name) {
  return csv.parseStrict(
    fs.readFileSync(path.join(DATA, name), 'utf8'),
    csv.HEADERS[name],
    `data/${name}`
  );
}

/**
 * Menulis ulang CSV unduhan dari baris yang sudah dibaca dan diperiksa, bukan
 * menyalin berkas aslinya. Dengan begitu yang terbit persis sama dengan yang
 * divalidasi, bukan sekadar berkas yang kebetulan ada di folder data/.
 */
function writeCsv(name, rows) {
  const header = csv.HEADERS[name];
  fs.writeFileSync(
    path.join(DOWNLOAD, name),
    csv.stringify(header, rows.map((row) => header.map((key) => row[key]))),
    'utf8'
  );
}

function writeJson(file, value) {
  fs.mkdirSync(path.dirname(file), { recursive: true });
  fs.writeFileSync(file, JSON.stringify(value), 'utf8');
}

/**
 * Menjaga agar nilai yang dipakai sebagai nama berkas benar-benar angka.
 *
 * `npm run validate` sudah menolak yang bukan, tetapi build harus tetap aman
 * bila dijalankan sendiri tanpa validasi lebih dulu: satu nilai berisi "../"
 * cukup untuk menulis berkas di luar dist/.
 */
function safeId(value, context) {
  if (!/^\d+$/.test(value)) {
    throw new Error(
      `Nilai id tidak aman dipakai sebagai nama berkas pada ${context}: ${JSON.stringify(value)}`
    );
  }
  return value;
}

function num(value) {
  if (value === '' || value === undefined || value === null) return null;
  const n = Number(value);
  return Number.isNaN(n) ? null : n;
}

function main() {
  const started = Date.now();
  fs.rmSync(DIST, { recursive: true, force: true });

  const provinces = readCsv('provinces.csv');
  const regencies = readCsv('regencies.csv');
  const districts = readCsv('districts.csv');
  const villages = readCsv('villages.csv');
  const islands = readCsv('islands.csv');
  const changes = readCsv('changes.csv');
  const metaRows = readCsv('meta.csv');

  const metaByCode = new Map(metaRows.map((row) => [row.code, row]));

  // ---------------------------------------------------------------- bentuk
  const shapeMeta = (code) => {
    const m = metaByCode.get(code);
    if (!m) return {};
    return {
      capital: m.capital || null,
      latitude: num(m.latitude),
      longitude: num(m.longitude),
      elevation_m: num(m.elevation_m),
      timezone_utc_offset: num(m.timezone_utc_offset),
      area_km2: num(m.area_km2),
      population: num(m.population),
    };
  };

  const province = (row) => ({ id: row.id, code: row.code, name: row.name });
  // type tetap memakai istilah resmi Kepmendagri. type_en adalah padanan
  // bahasa Inggris yang lazim, disediakan agar data ini terbaca di luar
  // Indonesia tanpa mengubah nilai aslinya.
  const regency = (row) => ({
    id: row.id,
    code: row.code,
    province_id: row.province_id,
    province_code: row.province_code,
    name: row.name,
    type: row.type,
    type_en: i18n.translate(i18n.REGENCY_TYPE, row.type),
  });
  const district = (row) => ({
    id: row.id,
    code: row.code,
    regency_id: row.regency_id,
    regency_code: row.regency_code,
    name: row.name,
  });
  const village = (row) => ({
    id: row.id,
    code: row.code,
    district_id: row.district_id,
    district_code: row.district_code,
    name: row.name,
    type: row.type,
    type_en: i18n.translate(i18n.VILLAGE_TYPE, row.type),
    postal_code: row.postal_code === '' ? null : row.postal_code,
  });
  const island = (row) => ({
    id: row.id,
    code: row.code,
    province_id: row.province_id,
    province_code: row.province_code,
    // Kosong bila pulau itu tercatat di tingkat provinsi saja.
    regency_id: row.regency_id === '' ? null : row.regency_id,
    regency_code: row.regency_code === '' ? null : row.regency_code,
    name: row.name,
    latitude: num(row.latitude),
    longitude: num(row.longitude),
    status: row.status === '' ? null : row.status,
    status_en: i18n.translate(i18n.ISLAND_STATUS, row.status),
    area_km2: num(row.area_km2),
    notes: row.notes === '' ? null : row.notes,
  });

  // ----------------------------------------------------------- peta induk
  // Endpoint rincian menyertakan nama seluruh induknya, supaya satu
  // permintaan sudah cukup untuk menyusun alamat lengkap. Daftar tidak ikut
  // diperkaya: di sana induknya sudah tersirat dari alamat yang dipanggil,
  // dan menambahkannya akan menggandakan nama yang sama ribuan kali.
  const olehId = (rows) => new Map(rows.map((row) => [row.id, row]));
  const provinceById = olehId(provinces);
  const regencyById = olehId(regencies);
  const districtById = olehId(districts);

  // Induk dijamin ada: scripts/validate.js menggagalkan build bila sebuah
  // wilayah menunjuk induk yang tidak terdaftar. Tetap diperiksa di sini,
  // supaya kekeliruan muncul sebagai galat, bukan sebagai nama kosong yang
  // diam-diam ikut terbit.
  const indukWajib = (map, id, konteks) => {
    const row = map.get(id);
    if (!row) throw new Error(konteks + ': induk ' + id + ' tidak ditemukan');
    return row;
  };

  const silsilahRegency = (row) => ({
    province_name: indukWajib(provinceById, row.province_id, 'regency ' + row.id).name,
  });

  const silsilahDistrict = (row) => {
    const r = indukWajib(regencyById, row.regency_id, 'district ' + row.id);
    return {
      regency_name: r.name,
      regency_type: r.type,
      regency_type_en: i18n.translate(i18n.REGENCY_TYPE, r.type),
      province_id: r.province_id,
      province_code: r.province_code,
      province_name: indukWajib(provinceById, r.province_id, 'district ' + row.id).name,
    };
  };

  const silsilahVillage = (row) => {
    const d = indukWajib(districtById, row.district_id, 'village ' + row.id);
    return {
      district_name: d.name,
      regency_id: d.regency_id,
      regency_code: d.regency_code,
      ...silsilahDistrict(d),
    };
  };

  const silsilahIsland = (row) => ({
    province_name: indukWajib(provinceById, row.province_id, 'island ' + row.id).name,
    regency_name:
      row.regency_id === ''
        ? null
        : indukWajib(regencyById, row.regency_id, 'island ' + row.id).name,
  });

  // ------------------------------------------------------------ indeks anak
  const groupBy = (rows, key) => {
    const map = new Map();
    for (const row of rows) {
      const k = row[key];
      if (!map.has(k)) map.set(k, []);
      map.get(k).push(row);
    }
    return map;
  };

  const regenciesByProvince = groupBy(regencies, 'province_id');
  const districtsByRegency = groupBy(districts, 'regency_id');
  const villagesByDistrict = groupBy(villages, 'district_id');
  const islandsByProvince = groupBy(islands, 'province_id');
  const islandsByRegency = groupBy(
    islands.filter((row) => row.regency_id !== ''),
    'regency_id'
  );

  // -------------------------------------------------------------- daftar
  console.log('Menulis daftar ...');
  writeJson(path.join(API, 'provinces.json'), provinces.map(province));
  writeJson(path.join(API, 'regencies.json'), regencies.map(regency));
  writeJson(path.join(API, 'districts.json'), districts.map(district));

  for (const [provinceId, rows] of regenciesByProvince)
    writeJson(
      path.join(API, 'regencies', `${safeId(provinceId, 'regencies/')}.json`),
      rows.map(regency)
    );
  for (const [regencyId, rows] of districtsByRegency)
    writeJson(
      path.join(API, 'districts', `${safeId(regencyId, 'districts/')}.json`),
      rows.map(district)
    );
  for (const [districtId, rows] of villagesByDistrict)
    writeJson(
      path.join(API, 'villages', `${safeId(districtId, 'villages/')}.json`),
      rows.map(village)
    );

  // -------------------------------------------------------------- detail
  console.log('Menulis detail ...');
  for (const row of provinces) {
    const children = regenciesByProvince.get(row.id) ?? [];
    writeJson(path.join(API, 'province', `${safeId(row.id, 'province/')}.json`), {
      ...province(row),
      ...shapeMeta(row.code),
      regencies_count: children.length,
    });
  }

  for (const row of regencies) {
    const children = districtsByRegency.get(row.id) ?? [];
    writeJson(path.join(API, 'regency', `${safeId(row.id, 'regency/')}.json`), {
      ...regency(row),
      ...silsilahRegency(row),
      ...shapeMeta(row.code),
      districts_count: children.length,
    });
  }

  for (const row of districts) {
    const children = villagesByDistrict.get(row.id) ?? [];
    writeJson(path.join(API, 'district', `${safeId(row.id, 'district/')}.json`), {
      ...district(row),
      ...silsilahDistrict(row),
      villages_count: children.length,
    });
  }

  for (const row of villages)
    writeJson(path.join(API, 'village', `${safeId(row.id, 'village/')}.json`), {
      ...village(row),
      ...silsilahVillage(row),
    });

  // ------------------------------------------- spesifikasi dan skema
  // Diterbitkan bersama data supaya alat pembangkit klien bisa menunjuk
  // langsung ke alamat terbitan, bukan ke repositori.
  fs.copyFileSync(path.join(ROOT, 'openapi.yaml'), path.join(DIST, 'openapi.yaml'));
  const schemaDir = path.join(ROOT, 'schema');
  fs.mkdirSync(path.join(DIST, 'schema'), { recursive: true });
  for (const nama of fs.readdirSync(schemaDir))
    fs.copyFileSync(path.join(schemaDir, nama), path.join(DIST, 'schema', nama));

  // ------------------------------------------------------- batas wilayah
  const boundaryDir = path.join(ROOT, 'data', 'boundaries');
  let boundaryCount = 0;
  if (fs.existsSync(boundaryDir)) {
    const salinFitur = (fc, target) => {
      for (const fitur of fc.features) {
        writeJson(path.join(target, `${safeId(fitur.properties.id, 'boundary/')}.geojson`), {
          type: 'FeatureCollection',
          features: [fitur],
        });
        boundaryCount++;
      }
    };

    const fileProvinsi = path.join(boundaryDir, 'provinces.geojson');
    if (fs.existsSync(fileProvinsi)) {
      const fc = JSON.parse(fs.readFileSync(fileProvinsi, 'utf8'));
      writeJson(path.join(API, 'boundaries', 'provinces.geojson'), fc);
      salinFitur(fc, path.join(API, 'boundary', 'province'));
    }

    const dirKabupaten = path.join(boundaryDir, 'regencies');
    if (fs.existsSync(dirKabupaten)) {
      for (const nama of fs.readdirSync(dirKabupaten)) {
        const fc = JSON.parse(fs.readFileSync(path.join(dirKabupaten, nama), 'utf8'));
        writeJson(
          path.join(API, 'boundaries', 'regencies', `${safeId(path.basename(nama, '.geojson'), 'boundaries/regencies/')}.geojson`),
          fc
        );
        salinFitur(fc, path.join(API, 'boundary', 'regency'));
      }
    }
  }

  // ------------------------------------------------- pemetaan kode lama
  const change = (row) => ({
    old_code: row.old_code === '' ? null : row.old_code,
    old_name: row.old_name === '' ? null : row.old_name,
    status: row.status,
    new_code: row.new_code === '' ? null : row.new_code,
    new_id: row.new_code === '' ? null : row.new_code.replace(/\./g, ''),
    new_name: row.new_name === '' ? null : row.new_name,
    confidence: row.confidence,
    note: row.note === '' ? null : row.note,
    note_en: row.note_en === '' ? null : row.note_en,
    note_code: row.note_code === '' ? null : row.note_code,
  });
  writeJson(path.join(API, 'changes.json'), {
    note:
      'Pemetaan kode wilayah 2022 ke kode yang berlaku sekarang. Baris yang tidak berubah sama sekali tidak dicantumkan. Baris berconfidence by_name dicocokkan lewat nama, bukan lewat dokumen resmi — periksa sendiri sebelum dipakai untuk migrasi.',
    rows: changes.map(change),
  });
  for (const row of changes) {
    if (row.old_code === '') continue;
    writeJson(
      path.join(API, 'change', `${safeId(row.old_code.replace(/\./g, ''), 'change/')}.json`),
      change(row)
    );
  }

  writeJson(path.join(API, 'islands.json'), islands.map(island));
  for (const [provinceId, rows] of islandsByProvince)
    writeJson(
      path.join(API, 'islands', 'province', `${safeId(provinceId, 'islands/province/')}.json`),
      rows.map(island)
    );
  for (const [regencyId, rows] of islandsByRegency)
    writeJson(
      path.join(API, 'islands', 'regency', `${safeId(regencyId, 'islands/regency/')}.json`),
      rows.map(island)
    );
  for (const row of islands)
    writeJson(path.join(API, 'island', `${safeId(row.id, 'island/')}.json`), {
      ...island(row),
      ...silsilahIsland(row),
    });

  // ------------------------------------------------------ indeks pencarian
  console.log('Menulis indeks pencarian ...');
  const searchIndex = [
    ...provinces.map((r) => [r.id, r.name, 1]),
    ...regencies.map((r) => [r.id, r.name, 2]),
    ...districts.map((r) => [r.id, r.name, 3]),
  ];
  writeJson(path.join(API, 'search-index.json'), {
    fields: ['id', 'name', 'level'],
    levels: { 1: 'province', 2: 'regency', 3: 'district' },
    note:
      'Desa/kelurahan ada di berkas terpisah agar berkas ini tetap ringan: ' +
      'api/search-index/villages/{provinceId}.json untuk satu provinsi, ' +
      'atau api/search-index/villages.json untuk seluruh Indonesia.',
    rows: searchIndex,
  });

  // Desa dipisah karena jumlahnya sebelas kali lipat seluruh isi indeks di
  // atas. Barisnya cukup [id, name]: kecamatan, kabupaten, dan provinsinya
  // adalah awalan dari id itu sendiri (6, 4, dan 2 angka pertama), jadi
  // mencantumkannya hanya akan menggandakan keterangan yang sudah ada.
  const barisDesa = (rows) => rows.map((r) => [r.id, r.name]);

  // villages.csv tidak memuat province_id; dua angka pertama id adalah
  // provinsinya, dan penyarangan itu sudah dijamin oleh scripts/validate.js.
  const villagesByProvince = groupBy(
    villages.map((r) => ({ ...r, province_id: r.id.slice(0, 2) })),
    'province_id'
  );

  for (const [provinceId, rows] of villagesByProvince)
    writeJson(
      path.join(
        API,
        'search-index',
        'villages',
        `${safeId(provinceId, 'search-index/villages/')}.json`
      ),
      {
        fields: ['id', 'name'],
        level: 'village',
        province_id: provinceId,
        note: 'Kecamatan, kabupaten/kota, dan provinsinya adalah 6, 4, dan 2 angka pertama id.',
        rows: barisDesa(rows),
      }
    );

  writeJson(path.join(API, 'search-index', 'villages.json'), {
    fields: ['id', 'name'],
    level: 'village',
    note:
      'Seluruh desa/kelurahan se-Indonesia. Berkas ini besar; untuk satu provinsi saja ' +
      'pakai api/search-index/villages/{provinceId}.json.',
    rows: barisDesa(villages),
  });

  writeJson(path.join(API, 'search-index', 'islands.json'), {
    fields: ['id', 'name'],
    level: 'island',
    note: 'Provinsi dan kabupaten/kotanya adalah 2 dan 4 angka pertama id; 00 berarti tingkat provinsi.',
    rows: islands.map((r) => [r.id, r.name]),
  });

  // --------------------------------------------------------------- unduhan
  console.log('Menulis berkas unduhan ...');
  const sets = {
    provinces: { rows: provinces, shape: province },
    regencies: { rows: regencies, shape: regency },
    districts: { rows: districts, shape: district },
    villages: { rows: villages, shape: village },
    islands: { rows: islands, shape: island },
  };

  fs.mkdirSync(DOWNLOAD, { recursive: true });
  for (const [name, { rows, shape }] of Object.entries(sets)) {
    writeJson(path.join(DOWNLOAD, `${name}.json`), rows.map(shape));
    writeCsv(`${name}.csv`, rows);
  }
  writeCsv('meta.csv', metaRows);
  writeCsv('changes.csv', changes);
  writeJson(path.join(DOWNLOAD, 'changes.json'), changes.map(change));

  // Satu berkas bersarang untuk yang ingin memuat semuanya sekaligus.
  writeJson(
    path.join(DOWNLOAD, 'nested.json'),
    provinces.map((p) => ({
      ...province(p),
      regencies: (regenciesByProvince.get(p.id) ?? []).map((r) => ({
        ...regency(r),
        districts: (districtsByRegency.get(r.id) ?? []).map((d) => ({
          ...district(d),
          villages: (villagesByDistrict.get(d.id) ?? []).map(village),
        })),
      })),
    }))
  );

  fs.writeFileSync(
    path.join(DOWNLOAD, 'wilayah.sql'),
    buildSql({ provinces, regencies, districts, villages, islands }),
    'utf8'
  );

  // ------------------------------------------------------------------ meta
  const info = {
    name: pkg.name,
    version: pkg.version,
    generated_at: new Date().toISOString(),
    legal_basis: sources.legal_basis,
    counts: {
      provinces: provinces.length,
      regencies: regencies.length,
      regencies_kabupaten: regencies.filter((r) => r.type === 'KABUPATEN').length,
      regencies_kota: regencies.filter((r) => r.type === 'KOTA').length,
      districts: districts.length,
      villages: villages.length,
      villages_desa: villages.filter((v) => v.type === 'DESA').length,
      villages_kelurahan: villages.filter((v) => v.type === 'KELURAHAN').length,
      villages_with_postal_code: villages.filter((v) => v.postal_code !== '').length,
      islands: islands.length,
      islands_inhabited: islands.filter((i) => i.status === 'BERPENGHUNI').length,
      islands_uninhabited: islands.filter((i) => i.status === 'TIDAK BERPENGHUNI').length,
      changes_from_2022: changes.length,
      boundaries: boundaryCount,
    },
    sources: sources.sources,
  };
  writeJson(path.join(API, 'meta.json'), info);

  // ------------------------------------------------------------- halaman
  const docs = path.join(ROOT, 'public');
  if (fs.existsSync(docs)) {
    for (const file of fs.readdirSync(docs))
      fs.copyFileSync(path.join(docs, file), path.join(DIST, file));
  }
  fs.writeFileSync(path.join(DIST, '.nojekyll'), '', 'utf8');

  const files = countFiles(DIST);
  console.log(
    `\nSelesai dalam ${((Date.now() - started) / 1000).toFixed(1)} detik — ${files.toLocaleString('id-ID')} berkas di dist/`
  );
}

function buildSql({ provinces, regencies, districts, villages, islands }) {
  /**
   * Menggandakan apostrof sesuai standar SQL.
   *
   * Backslash dan karakter kendali ditolak, bukan di-escape, karena aturannya
   * berbeda antar basis data: MySQL memperlakukan backslash sebagai escape,
   * PostgreSQL dalam mode standar tidak. Satu berkas yang berlaku di keduanya
   * hanya mungkin bila karakter itu memang tidak ada. `npm run validate` sudah
   * menolaknya lebih dulu; pemeriksaan di sini adalah jaring terakhir supaya
   * berkas SQL yang rusak tidak pernah ikut terbit.
   */
  const esc = (value) => {
    const text = String(value);
    if (/[\\\u0000-\u001f\u007f]/.test(text)) {
      throw new Error(
        `Nilai memuat backslash atau karakter kendali sehingga tidak aman ditulis ke SQL: ${JSON.stringify(text)}`
      );
    }
    return text.replace(/'/g, "''");
  };
  const lines = [
    '-- Data wilayah administrasi Indonesia',
    `-- Dibangkitkan ${new Date().toISOString()}`,
    '-- Kompatibel dengan MySQL, MariaDB, PostgreSQL, dan SQLite.',
    '',
    'CREATE TABLE provinces (',
    '  id    VARCHAR(2)  NOT NULL PRIMARY KEY,',
    '  code  VARCHAR(2)  NOT NULL,',
    '  name  VARCHAR(100) NOT NULL',
    ');',
    '',
    'CREATE TABLE regencies (',
    '  id          VARCHAR(4)  NOT NULL PRIMARY KEY,',
    '  code        VARCHAR(5)  NOT NULL,',
    '  province_id VARCHAR(2)  NOT NULL,',
    '  name        VARCHAR(100) NOT NULL,',
    '  type        VARCHAR(10) NOT NULL',
    ');',
    '',
    'CREATE TABLE districts (',
    '  id         VARCHAR(7)  NOT NULL PRIMARY KEY,',
    '  code       VARCHAR(8)  NOT NULL,',
    '  regency_id VARCHAR(4)  NOT NULL,',
    '  name       VARCHAR(100) NOT NULL',
    ');',
    '',
    'CREATE TABLE villages (',
    '  id          VARCHAR(10) NOT NULL PRIMARY KEY,',
    '  code        VARCHAR(13) NOT NULL,',
    '  district_id VARCHAR(7)  NOT NULL,',
    '  name        VARCHAR(100) NOT NULL,',
    '  type        VARCHAR(10) NOT NULL,',
    '  postal_code VARCHAR(5)',
    ');',
    '',
    'CREATE TABLE islands (',
    '  id          VARCHAR(9)  NOT NULL PRIMARY KEY,',
    '  code        VARCHAR(11) NOT NULL,',
    '  province_id VARCHAR(2)  NOT NULL,',
    '  regency_id  VARCHAR(4),',
    '  name        VARCHAR(100) NOT NULL,',
    '  latitude    DECIMAL(10,6),',
    '  longitude   DECIMAL(10,6),',
    '  status      VARCHAR(20),',
    '  area_km2    DECIMAL(12,4),',
    '  notes       VARCHAR(255)',
    ');',
    '',
  ];

  const insert = (table, columns, rows, pick) => {
    lines.push(`-- ${rows.length} baris`);
    const chunk = 500;
    for (let i = 0; i < rows.length; i += chunk) {
      const slice = rows.slice(i, i + chunk);
      lines.push(`INSERT INTO ${table} (${columns.join(', ')}) VALUES`);
      lines.push(
        slice
          .map(
            (row) =>
              '(' +
              pick(row)
                // Kolom kosong ditulis NULL, bukan string kosong, supaya
                // "belum ada datanya" tidak tertukar dengan "nilainya kosong".
                .map((v) => (v === '' || v == null ? 'NULL' : `'${esc(v)}'`))
                .join(',') +
              ')'
          )
          .join(',\n') + ';'
      );
    }
    lines.push('');
  };

  insert('provinces', ['id', 'code', 'name'], provinces, (r) => [r.id, r.code, r.name]);
  insert('regencies', ['id', 'code', 'province_id', 'name', 'type'], regencies, (r) => [
    r.id, r.code, r.province_id, r.name, r.type,
  ]);
  insert('districts', ['id', 'code', 'regency_id', 'name'], districts, (r) => [
    r.id, r.code, r.regency_id, r.name,
  ]);
  insert(
    'villages',
    ['id', 'code', 'district_id', 'name', 'type', 'postal_code'],
    villages,
    (r) => [r.id, r.code, r.district_id, r.name, r.type, r.postal_code]
  );
  insert(
    'islands',
    ['id', 'code', 'province_id', 'regency_id', 'name', 'latitude', 'longitude', 'status', 'area_km2', 'notes'],
    islands,
    (r) => [
      r.id, r.code, r.province_id, r.regency_id, r.name,
      r.latitude, r.longitude, r.status, r.area_km2, r.notes,
    ]
  );

  return lines.join('\n');
}

function countFiles(dir) {
  let total = 0;
  for (const entry of fs.readdirSync(dir, { withFileTypes: true })) {
    if (entry.isDirectory()) total += countFiles(path.join(dir, entry.name));
    else total++;
  }
  return total;
}

main();
