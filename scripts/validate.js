'use strict';

/**
 * Memeriksa keutuhan data di folder data/.
 *
 * Jalankan: npm run validate
 *
 * Keluar dengan kode 1 bila ada kesalahan, sehingga aman dipakai di CI.
 * Peringatan tidak menggagalkan, tetapi tetap dicetak.
 */

const fs = require('fs');
const path = require('path');
const csv = require('./lib/csv');
const i18n = require('./lib/i18n');

const DATA = path.join(__dirname, '..', 'data');

const errors = [];
const warnings = [];

const fail = (msg) => errors.push(msg);
const warn = (msg) => warnings.push(msg);

/**
 * Membaca CSV dengan bentuk yang ditegakkan: header harus persis, dan setiap
 * baris harus punya jumlah kolom yang sama. Berkas yang bentuknya meleset
 * dianggap kesalahan, bukan sesuatu yang boleh ditebak maksudnya.
 */
function readCsv(name) {
  return csv.parseStrict(
    fs.readFileSync(path.join(DATA, name), 'utf8'),
    csv.HEADERS[name],
    `data/${name}`
  );
}

/** Memastikan tidak ada kode ganda. */
function checkUnique(rows, name) {
  const seen = new Set();
  for (const row of rows) {
    if (seen.has(row.code)) fail(`${name}: kode ganda ${row.code}`);
    seen.add(row.code);
  }
}

/** Memastikan id adalah kode tanpa titik. */
function checkIdMatchesCode(rows, name) {
  for (const row of rows) {
    const expected = row.code.replace(/\./g, '');
    if (row.id !== expected)
      fail(`${name}: id ${row.id} tidak sesuai kode ${row.code}, seharusnya ${expected}`);
  }
}

/** Memastikan setiap baris punya induk yang benar-benar ada. */
function checkParent(rows, name, parentKey, parents, parentName) {
  const known = new Set(parents.map((p) => p.code));
  const idKey = parentKey.replace('_code', '_id');

  for (const row of rows) {
    const parent = row[parentKey];
    if (!known.has(parent))
      fail(`${name}: ${row.code} menunjuk ${parentName} ${parent} yang tidak ada`);
    if (!row.code.startsWith(parent + '.'))
      fail(`${name}: kode ${row.code} tidak bersarang di bawah ${parent}`);

    // Kolom id induk dipakai sebagai nama berkas saat build, jadi harus benar
    // dan harus angka murni. Nilai seperti "../x" akan menulis di luar dist/.
    const expected = parent.replace(/\./g, '');
    if (row[idKey] !== expected)
      fail(`${name}: ${idKey} pada ${row.code} bernilai "${row[idKey]}", seharusnya "${expected}"`);
  }
}

/** Memastikan tidak ada induk yang kosong tanpa anak. */
function checkNoOrphanParents(parents, children, key, parentName, childName) {
  const withChildren = new Set(children.map((c) => c[key]));
  for (const parent of parents) {
    if (!withChildren.has(parent.code))
      warn(`${parentName} ${parent.code} (${parent.name}) tidak punya ${childName}`);
  }
}

/**
 * Karakter yang boleh muncul dalam nama wilayah.
 *
 * Huruf beraksen diizinkan karena beberapa nama memakainya. Apostrof lurus dan
 * miring diizinkan karena banyak nama di Nias dan Aceh memerlukannya, misalnya
 * "Sogae'adu" dan "Hilisalawa'ahe". Selebihnya ditolak.
 */
const NAME_ALLOWED = /^[A-Za-zÀ-ÿ0-9 '’(),\-./]+$/;

/**
 * Batas kewajaran koordinat, dilonggarkan sedikit dari batas sebenarnya.
 *
 * Titik paling utara Indonesia adalah Pulau Rondo di Sabang pada sekitar
 * 6,07° LU, paling selatan Pulau Pamana di Rote pada sekitar 11,0° LS, paling
 * barat Pulau Benggala pada sekitar 95,0° BT, dan paling timur perbatasan
 * Papua pada 141,0° BT. Nilai di luar ini hampir pasti salah ketik.
 */
const LAT_MIN = -11.2;
const LAT_MAX = 6.2;
const LNG_MIN = 94.5;
const LNG_MAX = 141.5;

/** Awalan yang membuat aplikasi lembar sebar memperlakukan sel sebagai rumus. */
const FORMULA_PREFIX = /^[=+\-@\t\r]/;

/** Kode resmi: 2, 5, 8, atau 13 karakter dengan pemisah titik. */
const CODE_PATTERN = /^\d{2}(\.\d{2}(\.\d{2}(\.\d{4})?)?)?$/;

function checkNames(rows, name) {
  for (const row of rows) {
    if (row.name.trim() === '') fail(`${name}: ${row.code} tidak punya nama`);
    if (row.name !== row.name.trim())
      fail(`${name}: nama ${row.code} punya spasi di tepi`);
    if (/\s{2,}/.test(row.name))
      warn(`${name}: nama ${row.code} punya spasi ganda — "${row.name}"`);

    // Karakter kendali dan backslash merusak ekspor SQL lintas basis data,
    // karena MySQL memperlakukan backslash sebagai escape sedangkan
    // PostgreSQL standar tidak.
    if (/[\u0000-\u001f\u007f]/.test(row.name))
      fail(`${name}: nama ${row.code} memuat karakter kendali`);
    if (row.name.includes('\\'))
      fail(`${name}: nama ${row.code} memuat backslash`);

    // Menjaga keluaran HTML dan JSON tetap aman walau data hulu berubah.
    if (/[<>&]/.test(row.name))
      fail(`${name}: nama ${row.code} memuat karakter markup — "${row.name}"`);

    // Mencegah rumus tak sengaja berjalan saat CSV dibuka di Excel atau Calc.
    if (FORMULA_PREFIX.test(row.name))
      fail(`${name}: nama ${row.code} diawali karakter rumus — "${row.name}"`);

    if (!NAME_ALLOWED.test(row.name))
      fail(`${name}: nama ${row.code} memuat karakter tak dikenal — "${row.name}"`);
  }
}

function checkCodeFormat(rows, name, expectedParts) {
  for (const row of rows) {
    if (!CODE_PATTERN.test(row.code))
      fail(`${name}: kode ${row.code} tidak sesuai pola resmi`);
    if (row.code.split('.').length !== expectedParts)
      fail(`${name}: kode ${row.code} seharusnya terdiri atas ${expectedParts} bagian`);
    if (!/^\d+$/.test(row.id))
      fail(`${name}: id ${row.id} bukan angka murni`);
  }
}

/**
 * Memeriksa berkas GeoJSON batas wilayah.
 *
 * Batas wilayah bersifat pelengkap: bila folder data/boundaries belum ada,
 * pemeriksaan ini dilewati dan validasi tetap dianggap lolos.
 */
function checkBoundaries(provinces, regencies, namaResmi) {
  const dir = path.join(DATA, 'boundaries');
  if (!fs.existsSync(dir)) {
    warn('boundaries: folder data/boundaries belum ada, pemeriksaan batas dilewati');
    return;
  }

  const PROPERTI_SAH = new Set(['code', 'id', 'name', 'latitude', 'longitude']);
  const angkaAtauNull = (nilai) => nilai === null || Number.isFinite(nilai);

  const periksaBerkas = (file, label, kodeSah) => {
    let fc;
    try {
      fc = JSON.parse(fs.readFileSync(file, 'utf8'));
    } catch (err) {
      fail(`boundaries: ${label} bukan JSON yang sah — ${err.message}`);
      return 0;
    }
    if (fc.type !== 'FeatureCollection' || !Array.isArray(fc.features)) {
      fail(`boundaries: ${label} bukan FeatureCollection`);
      return 0;
    }

    for (const fitur of fc.features) {
      const kode = fitur?.properties?.code;
      if (!kodeSah.has(kode)) {
        fail(`boundaries: ${label} memuat kode ${kode} yang tidak ada di data wilayah`);
        continue;
      }
      if (fitur.properties.id !== String(kode).replace(/\./g, ''))
        fail(`boundaries: ${label} punya id yang tidak sepadan dengan kode ${kode}`);

      // Nama pada batas harus sama persis dengan nama di data utama, supaya
      // peta tidak menampilkan nama yang berbeda dari daftar wilayah.
      if (fitur.properties.name !== namaResmi.get(kode))
        fail(
          `boundaries: nama ${kode} tertulis "${fitur.properties.name}", sedangkan data wilayah "${namaResmi.get(kode)}"`
        );

      for (const key of Object.keys(fitur.properties)) {
        if (!PROPERTI_SAH.has(key))
          fail(`boundaries: ${kode} punya properti "${key}" yang tidak dikenal`);
      }
      if (!angkaAtauNull(fitur.properties.latitude) || !angkaAtauNull(fitur.properties.longitude))
        fail(`boundaries: titik pusat ${kode} bukan angka`);
      if (fitur.geometry?.type !== 'MultiPolygon')
        fail(`boundaries: geometri ${kode} bertipe ${fitur.geometry?.type}, seharusnya MultiPolygon`);

      for (const polygon of fitur.geometry.coordinates) {
        for (const ring of polygon) {
          if (ring.length < 4) {
            fail(`boundaries: cincin pada ${kode} hanya punya ${ring.length} titik`);
            continue;
          }
          const awal = ring[0];
          const akhir = ring[ring.length - 1];
          if (awal[0] !== akhir[0] || awal[1] !== akhir[1])
            fail(`boundaries: cincin pada ${kode} tidak tertutup`);
          let diLuar = false;
          for (const titik of ring) {
            if (!Array.isArray(titik) || titik.length !== 2) {
              fail(`boundaries: titik pada ${kode} bukan pasangan bujur-lintang`);
              break;
            }
            const [lng, lat] = titik;
            if (!Number.isFinite(lat) || !Number.isFinite(lng)) {
              fail(`boundaries: titik pada ${kode} bukan angka`);
              break;
            }
            if (!diLuar && (lat < LAT_MIN || lat > LAT_MAX || lng < LNG_MIN || lng > LNG_MAX)) {
              warn(`boundaries: titik ${kode} di luar wilayah Indonesia — ${lat}, ${lng}`);
              diLuar = true; // Satu peringatan per cincin sudah cukup.
            }
          }
        }
      }
    }
    return fc.features.length;
  };

  const kodeProvinsi = new Set(provinces.map((r) => r.code));
  const kodeKabupaten = new Set(regencies.map((r) => r.code));

  const fileProvinsi = path.join(dir, 'provinces.geojson');
  let jumlahProvinsi = 0;
  if (fs.existsSync(fileProvinsi))
    jumlahProvinsi = periksaBerkas(fileProvinsi, 'provinces.geojson', kodeProvinsi);
  else fail('boundaries: provinces.geojson belum ada');

  let jumlahKabupaten = 0;
  const dirKabupaten = path.join(dir, 'regencies');
  if (fs.existsSync(dirKabupaten)) {
    for (const nama of fs.readdirSync(dirKabupaten)) {
      jumlahKabupaten += periksaBerkas(
        path.join(dirKabupaten, nama),
        `regencies/${nama}`,
        kodeKabupaten
      );
    }
  }

  if (jumlahProvinsi !== provinces.length)
    warn(`boundaries: ${jumlahProvinsi} dari ${provinces.length} provinsi punya batas`);
  if (jumlahKabupaten !== regencies.length)
    warn(`boundaries: ${jumlahKabupaten} dari ${regencies.length} kabupaten/kota punya batas`);

  boundaryCounts.provinces = jumlahProvinsi;
  boundaryCounts.regencies = jumlahKabupaten;
}

const boundaryCounts = { provinces: 0, regencies: 0 };

function main() {
  const provinces = readCsv('provinces.csv');
  const regencies = readCsv('regencies.csv');
  const districts = readCsv('districts.csv');
  const villages = readCsv('villages.csv');
  const islands = readCsv('islands.csv');
  const meta = readCsv('meta.csv');
  const changes = readCsv('changes.csv');

  for (const [rows, name, parts] of [
    [provinces, 'provinces', 1],
    [regencies, 'regencies', 2],
    [districts, 'districts', 3],
    [villages, 'villages', 4],
  ]) {
    checkUnique(rows, name);
    checkIdMatchesCode(rows, name);
    checkCodeFormat(rows, name, parts);
    checkNames(rows, name);
  }

  // Ibu kota ikut diekspor ke CSV dan JSON, jadi diperiksa dengan aturan
  // yang sama seperti nama wilayah.
  const NUMERIC = /^-?\d+(\.\d+)?$/;
  const NUMERIC_COLUMNS = [
    'latitude',
    'longitude',
    'elevation_m',
    'timezone_utc_offset',
    'area_km2',
    'population',
  ];

  for (const row of meta) {
    checkIdMatchesCode([row], 'meta');

    // Kolom angka pun berakhir di CSV, jadi nilai bukan angka di sana sama
    // berbahayanya dengan nama yang diawali tanda sama dengan.
    for (const column of NUMERIC_COLUMNS) {
      const value = row[column];
      if (value !== '' && !NUMERIC.test(value))
        fail(`meta: ${column} pada ${row.code} bukan angka — "${value}"`);
    }

    if (row.capital === '') continue;
    if (/[<>&\\]/.test(row.capital) || /[\u0000-\u001f\u007f]/.test(row.capital))
      fail(`meta: ibu kota ${row.code} memuat karakter terlarang — "${row.capital}"`);
    if (FORMULA_PREFIX.test(row.capital))
      fail(`meta: ibu kota ${row.code} diawali karakter rumus — "${row.capital}"`);
    if (!NAME_ALLOWED.test(row.capital))
      fail(`meta: ibu kota ${row.code} memuat karakter tak dikenal — "${row.capital}"`);
  }

  // Pulau: kode berpola dua digit provinsi, dua digit kabupaten/kota, lalu
  // lima digit nomor urut, jadi polanya berbeda dari wilayah administratif.
  const ISLAND_CODE = /^\d{2}\.\d{2}\.\d{5}$/;
  const ISLAND_STATUS = new Set(['BERPENGHUNI', 'TIDAK BERPENGHUNI', '']);
  checkUnique(islands, 'islands');
  checkIdMatchesCode(islands, 'islands');
  checkNames(islands, 'islands');
  for (const row of islands) {
    if (!ISLAND_CODE.test(row.code))
      fail(`islands: kode ${row.code} tidak sesuai pola`);
    if (!ISLAND_STATUS.test && !ISLAND_STATUS.has(row.status))
      fail(`islands: status ${row.code} tidak dikenal — "${row.status}"`);
    for (const column of ['latitude', 'longitude', 'area_km2']) {
      const value = row[column];
      if (value !== '' && !/^-?\d+(\.\d+)?$/.test(value))
        fail(`islands: ${column} pada ${row.code} bukan angka — "${value}"`);
    }
    const lat = Number(row.latitude);
    const lng = Number(row.longitude);
    if (row.latitude !== '' && (lat < LAT_MIN || lat > LAT_MAX))
      warn(`islands: lintang ${row.code} di luar wilayah Indonesia — ${lat}`);
    if (row.longitude !== '' && (lng < LNG_MIN || lng > LNG_MAX))
      warn(`islands: bujur ${row.code} di luar wilayah Indonesia — ${lng}`);
    // Catatan adalah teks bebas dan memuat notasi koordinat seperti
    // 02°52'10.00" U, jadi daftar karakter nama tidak berlaku di sini.
    // Yang dicegah hanya yang berbahaya saat ditulis ke CSV, SQL, atau HTML.
    if (row.notes !== '') {
      if (/[<>&\\]/.test(row.notes) || /[\u0000-\u001f\u007f]/.test(row.notes))
        fail(`islands: catatan ${row.code} memuat karakter terlarang`);
      if (FORMULA_PREFIX.test(row.notes))
        fail(`islands: catatan ${row.code} diawali karakter rumus`);
    }
  }

  // Kode pos: lima angka, atau kosong bila data hulu belum punya.
  for (const row of villages) {
    if (row.postal_code !== '' && !/^\d{5}$/.test(row.postal_code))
      fail(`villages: kode pos ${row.code} tidak berupa lima angka — "${row.postal_code}"`);
  }

  // Pemetaan kode lama ke kode baru. Kode lama sengaja tidak dicocokkan ke
  // data sekarang: banyak di antaranya memang sudah tidak berlaku.
  const STATUS = new Set(['reformatted', 'renamed', 'moved', 'removed', 'added']);
  const CONFIDENCE = new Set(['exact', 'by_name']);
  const namaSekarang = new Map(
    [...provinces, ...regencies, ...districts, ...villages].map((r) => [r.code, r.name])
  );
  const kodeBaru = new Set(namaSekarang.keys());

  /** Teks bebas pada changes.csv diperiksa seperti kolom teks lainnya. */
  const periksaTeks = (nilai, label) => {
    if (nilai === '') return;
    if (/[<>&\\]/.test(nilai) || /[\u0000-\u001f\u007f]/.test(nilai))
      fail(`changes: ${label} memuat karakter terlarang — "${nilai}"`);
    if (FORMULA_PREFIX.test(nilai))
      fail(`changes: ${label} diawali karakter rumus — "${nilai}"`);
  };
  const sudah = new Set();
  for (const row of changes) {
    if (!STATUS.has(row.status))
      fail(`changes: status tidak dikenal pada ${row.old_code || row.new_code} — "${row.status}"`);
    if (!CONFIDENCE.has(row.confidence))
      fail(`changes: confidence tidak dikenal pada ${row.old_code} — "${row.confidence}"`);
    if (row.status === 'removed') {
      if (row.new_code !== '')
        fail(`changes: ${row.old_code} berstatus removed tetapi punya kode baru`);
    } else if (!kodeBaru.has(row.new_code)) {
      fail(`changes: ${row.old_code || '(baru)'} menunjuk kode ${row.new_code} yang tidak ada`);
    }
    if (row.old_code !== '' && !CODE_PATTERN.test(row.old_code))
      fail(`changes: kode lama ${row.old_code} tidak sesuai pola`);
    if (row.status !== 'added' && row.old_code === '')
      fail(`changes: baris berstatus ${row.status} tanpa kode lama`);
    if (row.new_code !== '' && !CODE_PATTERN.test(row.new_code))
      fail(`changes: kode baru ${row.new_code} tidak sesuai pola`);

    periksaTeks(row.old_name, `nama lama ${row.old_code}`);
    periksaTeks(row.new_name, `nama baru ${row.new_code}`);
    periksaTeks(row.note, `catatan ${row.old_code || row.new_code}`);
    periksaTeks(row.note_en, `catatan Inggris ${row.old_code || row.new_code}`);
    periksaTeks(row.note_code, `kode alasan ${row.old_code || row.new_code}`);

    // Catatan tidak boleh berisi teks sembarang. Ia selalu diturunkan dari
    // note_code, jadi ketiga kolom itu wajib cocok. Pemeriksaan ini menutup
    // jalan masuk teks asing ke changes.csv lewat penyuntingan manual atau
    // data hulu, sekaligus menjaga kedua bahasanya tetap sejalan.
    const kodeAlasan = row.note_code;
    if (kodeAlasan !== '' && !Object.prototype.hasOwnProperty.call(i18n.NOTE, kodeAlasan)) {
      fail(`changes: kode alasan tidak dikenal pada ${row.old_code || row.new_code} — "${kodeAlasan}"`);
    } else {
      if (row.note !== i18n.noteText(kodeAlasan, 'id'))
        fail(
          `changes: catatan pada ${row.old_code || row.new_code} tidak sesuai note_code "${kodeAlasan}" — "${row.note}"`
        );
      if (row.note_en !== i18n.noteText(kodeAlasan, 'en'))
        fail(
          `changes: catatan Inggris pada ${row.old_code || row.new_code} tidak sesuai note_code "${kodeAlasan}" — "${row.note_en}"`
        );
    }
    if (row.old_name !== '' && !NAME_ALLOWED.test(row.old_name))
      fail(`changes: nama lama ${row.old_code} memuat karakter tak dikenal — "${row.old_name}"`);

    // Nama baru harus sama persis dengan nama yang berlaku sekarang, supaya
    // pemetaan tidak diam-diam menyimpang dari data utama.
    if (row.new_code !== '' && namaSekarang.get(row.new_code) !== row.new_name)
      fail(
        `changes: nama baru ${row.new_code} tertulis "${row.new_name}", sedangkan data sekarang "${namaSekarang.get(row.new_code)}"`
      );
    // Satu kode baru tidak boleh menjadi penerus dua kode lama sekaligus.
    if (row.new_code !== '') {
      if (sudah.has(row.new_code))
        fail(`changes: kode ${row.new_code} dipakai sebagai penerus lebih dari sekali`);
      sudah.add(row.new_code);
    }
  }

  checkParent(regencies, 'regencies', 'province_code', provinces, 'provinsi');
  checkParent(districts, 'districts', 'regency_code', regencies, 'kabupaten/kota');
  checkParent(villages, 'villages', 'district_code', districts, 'kecamatan');
  checkParent(islands, 'islands', 'province_code', provinces, 'provinsi');
  // Kedua kolom kabupaten/kota harus sama-sama terisi atau sama-sama kosong,
  // dan hanya boleh kosong bila bagian kabupaten pada kodenya memang "00".
  // Tanpa ini, satu kolom yang kosong sendirian akan melewati pemeriksaan
  // induk di bawah tanpa pernah diperiksa.
  for (const row of islands) {
    if ((row.regency_code === '') !== (row.regency_id === ''))
      fail(`islands: ${row.code} punya kolom kabupaten/kota yang tidak sepadan`);
    const bagian = row.code.split('.')[1];
    if ((row.regency_code === '') !== (bagian === '00'))
      fail(
        `islands: ${row.code} berkabupaten "${row.regency_code}" tetapi bagian kode kabupaten "${bagian}"`
      );
  }
  // Pulau yang tercatat hanya di tingkat provinsi tidak punya kabupaten/kota,
  // jadi hanya yang terisi yang dicocokkan.
  checkParent(
    islands.filter((row) => row.regency_code !== ''),
    'islands',
    'regency_code',
    regencies,
    'kabupaten/kota'
  );

  checkNoOrphanParents(provinces, regencies, 'province_code', 'Provinsi', 'kabupaten/kota');
  checkNoOrphanParents(regencies, districts, 'regency_code', 'Kabupaten/kota', 'kecamatan');
  checkNoOrphanParents(districts, villages, 'district_code', 'Kecamatan', 'desa/kelurahan');

  // Tipe kabupaten/kota harus sesuai awalan namanya.
  for (const row of regencies) {
    const expected = /^kota\b/i.test(row.name) ? 'KOTA' : 'KABUPATEN';
    if (row.type !== expected)
      fail(`regencies: ${row.code} bertipe ${row.type}, nama "${row.name}" menunjukkan ${expected}`);
  }

  // Tipe desa/kelurahan harus sesuai digit pertama kode urut.
  for (const row of villages) {
    const serial = row.code.slice(row.code.lastIndexOf('.') + 1);
    const expected = serial.startsWith('1') ? 'KELURAHAN' : 'DESA';
    if (row.type !== expected)
      fail(`villages: ${row.code} bertipe ${row.type}, kode urut ${serial} menunjukkan ${expected}`);
  }

  // Metadata hanya untuk provinsi dan kabupaten/kota.
  const level12 = new Set([...provinces, ...regencies].map((r) => r.code));
  for (const row of meta) {
    if (!level12.has(row.code))
      fail(`meta: kode ${row.code} bukan provinsi maupun kabupaten/kota`);
    const lat = Number(row.latitude);
    const lng = Number(row.longitude);
    if (row.latitude !== '' && (lat < LAT_MIN || lat > LAT_MAX))
      warn(`meta: lintang ${row.code} di luar wilayah Indonesia — ${lat}`);
    if (row.longitude !== '' && (lng < LNG_MIN || lng > LNG_MAX))
      warn(`meta: bujur ${row.code} di luar wilayah Indonesia — ${lng}`);
  }
  for (const row of [...provinces, ...regencies]) {
    if (!meta.some((m) => m.code === row.code))
      warn(`meta: ${row.code} (${row.name}) belum punya metadata`);
  }

  checkBoundaries(provinces, regencies, namaSekarang);

  // Ringkasan
  console.log('Jumlah baris');
  console.log(`  provinsi          ${provinces.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(`  kabupaten/kota    ${regencies.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(`  kecamatan         ${districts.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(`  desa/kelurahan    ${villages.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(`  pulau             ${islands.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(`  metadata          ${meta.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(`  perubahan kode    ${changes.length.toLocaleString('id-ID').padStart(7)}`);
  console.log(
    `  batas wilayah     ${(boundaryCounts.provinces + boundaryCounts.regencies).toLocaleString('id-ID').padStart(7)}`
  );

  if (warnings.length) {
    console.log(`\n${warnings.length} peringatan`);
    for (const w of warnings.slice(0, 40)) console.log(`  ! ${w}`);
    if (warnings.length > 40) console.log(`  ... dan ${warnings.length - 40} lainnya`);
  }

  if (errors.length) {
    console.error(`\n${errors.length} kesalahan`);
    for (const e of errors.slice(0, 40)) console.error(`  x ${e}`);
    if (errors.length > 40) console.error(`  ... dan ${errors.length - 40} lainnya`);
    process.exit(1);
  }

  console.log('\nSemua pemeriksaan lolos.');
}

main();
