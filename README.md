# Data Wilayah Indonesia

***Bahasa Indonesia** · [English](README.en.md)*

Data dan API statis wilayah administrasi Indonesia, sesuai **Keputusan Menteri Dalam Negeri Nomor 300.2.2-2430 Tahun 2025**.

Tanpa kunci API, tanpa batas permintaan, tanpa basis data. Isinya berkas JSON biasa yang bisa diambil dari mana saja — peramban, ponsel, server, atau skrip sekali pakai.

| | |
| --- | ---: |
| Provinsi | 38 |
| Kabupaten | 416 |
| Kota | 98 |
| Kecamatan | 7.285 |
| Desa | 75.266 |
| Kelurahan | 8.496 |
| Pulau | 17.374 |

**Dokumentasi dan demo:** <https://alfana.github.io/data-wilayah-indonesia/>

---

## Bahasa

Nama berkas, nama field, spesifikasi OpenAPI, JSON Schema, dan tipe TypeScript
seluruhnya berbahasa Inggris, supaya API ini bisa dipakai pengembang di luar
Indonesia tanpa menebak artinya.

Nilai yang berasal dari Kepmendagri tetap berbahasa Indonesia, karena itu
istilah hukum, bukan kata biasa. Padanan Inggris yang lazim disediakan di
sebelahnya, pada field berakhiran `_en`:

| Nilai asli | Field Inggris | Isinya |
| --- | --- | --- |
| `type: "KABUPATEN"` | `type_en` | `"REGENCY"` |
| `type: "KOTA"` | `type_en` | `"CITY"` |
| `type: "DESA"` | `type_en` | `"VILLAGE"` |
| `type: "KELURAHAN"` | `type_en` | `"URBAN_VILLAGE"` |
| `status: "BERPENGHUNI"` | `status_en` | `"INHABITED"` |
| `status: "TIDAK BERPENGHUNI"` | `status_en` | `"UNINHABITED"` |

**Padanan itu hanya istilah yang lazim, bukan padanan hukum.** Saat merujuk
dokumen resmi, pakai nilai aslinya. Field `_en` disediakan supaya antarmuka
berbahasa Inggris punya sesuatu untuk ditampilkan, bukan supaya nilai
aslinya ditinggalkan.

Nama wilayah dan kolom `notes` pada pulau tidak pernah diterjemahkan. Namanya
adalah identitasnya.

Keluaran konsol `npm run *` berbahasa Indonesia.

## Mulai cepat

```js
const base = 'https://alfana.github.io/data-wilayah-indonesia/';

const provinsi = await fetch(base + 'api/provinces.json').then((r) => r.json());
const kota     = await fetch(base + 'api/regencies/32.json').then((r) => r.json());
const kecamatan = await fetch(base + 'api/districts/3273.json').then((r) => r.json());
const kelurahan = await fetch(base + 'api/villages/327301.json').then((r) => r.json());
```

Contoh lengkap untuk bahasa lain ada di [`examples/`](examples): [JavaScript](examples/javascript.js) · [Python](examples/python.py) · [PHP](examples/php.php) · [Laravel](examples/laravel.md) · [Dart/Flutter](examples/dart.dart) · [Go](examples/go.go). Tipe TypeScript tersedia di [`types/index.d.ts`](types/index.d.ts).

## Endpoint

Semua alamat relatif terhadap `https://alfana.github.io/data-wilayah-indonesia/`.

### Daftar

| Alamat | Isi |
| --- | --- |
| `api/provinces.json` | 38 provinsi |
| `api/regencies.json` | 514 kabupaten/kota, seluruh Indonesia |
| `api/districts.json` | 7.285 kecamatan, seluruh Indonesia |
| `api/regencies/{provinceId}.json` | kabupaten/kota dalam satu provinsi |
| `api/districts/{regencyId}.json` | kecamatan dalam satu kabupaten/kota |
| `api/villages/{districtId}.json` | desa/kelurahan dalam satu kecamatan |
| `api/islands.json` | 17.374 pulau, seluruh Indonesia |
| `api/islands/province/{provinceId}.json` | pulau dalam satu provinsi |
| `api/islands/regency/{regencyId}.json` | pulau dalam satu kabupaten/kota |

### Rincian satu wilayah

| Alamat | Isi |
| --- | --- |
| `api/province/{id}.json` | provinsi, termasuk ibu kota, koordinat, luas, penduduk |
| `api/regency/{id}.json` | kabupaten/kota, dengan metadata yang sama |
| `api/district/{id}.json` | kecamatan |
| `api/village/{id}.json` | desa/kelurahan, termasuk kode pos dan nama seluruh induknya |
| `api/island/{id}.json` | pulau, termasuk koordinat, luas, dan status penghunian |

### Lain-lain

| Alamat | Isi |
| --- | --- |
| `api/search-index.json` | indeks ringkas provinsi, kabupaten/kota, dan kecamatan untuk pencarian di sisi klien |
| `api/search-index/villages.json` | seluruh 83.762 desa/kelurahan sebagai pasangan `[id, nama]`, 2,2 MB |
| `api/search-index/villages/{provinceId}.json` | desa/kelurahan dalam satu provinsi saja, rata-rata 60 KB |
| `api/search-index/islands.json` | seluruh 17.374 pulau sebagai pasangan `[id, nama]` |
| `api/meta.json` | versi data, dasar hukum, jumlah baris, dan daftar sumber |
| `openapi.yaml` | spesifikasi OpenAPI 3.1 untuk seluruh endpoint |
| `schema/*.schema.json` | JSON Schema tiap bentuk data |
| `api/boundaries/provinces.geojson` | batas seluruh 38 provinsi |
| `api/boundaries/regencies/{provinceCode}.geojson` | batas kabupaten/kota dalam satu provinsi |
| `api/boundary/province/{id}.geojson` | batas satu provinsi |
| `api/boundary/regency/{id}.geojson` | batas satu kabupaten/kota |
| `api/changes.json` | seluruh perubahan kode 2022 ke kode sekarang |
| `api/change/{oldId}.json` | nasib satu kode lama: diganti nama, pindah kode, atau dihapus |

## Bentuk data

```jsonc
// api/provinces.json
[{ "id": "11", "code": "11", "name": "Aceh" }]

// api/regencies/32.json
[{
  "id": "3273", "code": "32.73",
  "province_id": "32", "province_code": "32",
  "name": "Kota Bandung", "type": "KOTA"
}]

// api/village/1101012001.json
{
  "id": "1101012001", "code": "11.01.01.2001",
  "district_id": "110101", "district_code": "11.01.01",
  "name": "Keude Bakongan", "type": "DESA"
}

// api/province/32.json
{
  "id": "32", "code": "32", "name": "Jawa Barat",
  "capital": "Bandung",
  "latitude": -6.902224715926122, "longitude": 107.61875975420881,
  "elevation_m": 739, "timezone_utc_offset": 7,
  "area_km2": 37053.331, "population": 51316378,
  "regencies_count": 27
}
```

### Rincian membawa nama induknya

Endpoint **rincian** menyertakan nama seluruh induk sampai provinsi, jadi satu
permintaan sudah cukup untuk menyusun alamat lengkap:

```jsonc
// api/village/1101012001.json
{
  "id": "1101012001", "code": "11.01.01.2001",
  "name": "Keude Bakongan", "type": "DESA", "type_en": "VILLAGE",
  "postal_code": "23773",

  "district_id": "110101",  "district_code": "11.01.01",  "district_name": "Bakongan",
  "regency_id":  "1101",    "regency_code":  "11.01",     "regency_name":  "Kabupaten Aceh Selatan",
  "regency_type": "KABUPATEN", "regency_type_en": "REGENCY",
  "province_id": "11",      "province_code": "11",        "province_name": "Aceh"
}
```

Endpoint **daftar** tidak membawanya, dan memang sebaiknya begitu: di sana
induknya sudah tersirat dari alamat yang Anda panggil, dan mencantumkannya akan
menggandakan nama yang sama ribuan kali.

### Mencari berdasarkan nama

`api/search-index.json` memuat provinsi, kabupaten/kota, dan kecamatan — 7.837
baris, 200 KB. Cukup kecil untuk dimuat sekali di peramban.

Desa dipisah karena jumlahnya sebelas kali lipat:

```js
// Satu provinsi saja — rata-rata 60 KB.
const idx = await fetch(base + 'api/search-index/villages/32.json').then((r) => r.json());
const cocok = idx.rows.filter(([, nama]) => nama.toLowerCase().includes('sukarasa'));

// Seluruh Indonesia sekaligus — 2,2 MB.
const semua = await fetch(base + 'api/search-index/villages.json').then((r) => r.json());
```

Barisnya cukup `[id, nama]`. Kecamatan, kabupaten/kota, dan provinsinya adalah
6, 4, dan 2 angka pertama `id` itu sendiri, jadi tidak perlu disebut ulang.

### Dua bentuk kode

Setiap wilayah punya `id` dan `code`, dan keduanya selalu disertakan.

- `id` — kode tanpa titik, misalnya `3273011001`. Inilah yang dipakai pada alamat endpoint.
- `code` — kode resmi bertitik seperti tertulis di Kepmendagri, misalnya `32.73.01.1001`.

Panjang `id` menentukan tingkatannya: 2 digit provinsi, 4 digit kabupaten/kota, 6 digit kecamatan, 10 digit desa/kelurahan. Kode induk adalah awalan kode anaknya, jadi `3273011001` pasti berada di kecamatan `327301`, kabupaten/kota `3273`, provinsi `32`. Sifat ini membuat penyaringan bisa dilakukan tanpa memanggil endpoint tambahan.

### Kode pos

Setiap desa dan kelurahan membawa `postal_code` berupa lima angka. Seluruh 83.762
baris sudah terisi. Nilainya `null` bila suatu saat data hulu belum mencatatnya.

Satu kode pos sering dipakai oleh banyak desa, dan beberapa desa besar dilayani
lebih dari satu kode pos. Yang tercatat di sini adalah satu kode pos utama per
desa, jadi jangan dipakai sebagai satu-satunya penentu alamat.

### Pulau

Pulau berkode `PP.KK.NNNNN`: dua digit provinsi, dua digit kabupaten/kota, lalu
lima digit nomor urut. Bila bagian kabupaten/kota berupa `00`, pulau itu tercatat
di tingkat provinsi dan belum dibagi ke kabupaten/kota mana pun — pada JSON,
`regency_id` dan `regency_code` bernilai `null`. Ada 56 pulau seperti itu.

Status penghunian bernilai `BERPENGHUNI` (1.588 pulau), `TIDAK BERPENGHUNI`
(12.985 pulau), atau `null` bila belum tercatat (2.801 pulau).

Kolom `notes` memuat catatan resmi, umumnya penyesuaian koordinat atau penanda
PPKT, yaitu Pulau Kecil Terluar.

### Jenis wilayah

`type` pada kabupaten/kota bernilai `KABUPATEN` atau `KOTA`. Pada desa/kelurahan bernilai `DESA` atau `KELURAHAN`, diturunkan dari kode urut sesuai aturan Kemendagri: kelurahan berkode urut `1xxx`, desa `2xxx`.

Setiap baris juga membawa `type_en`, dan pulau membawa `status_en`. Lihat
[Bahasa](#bahasa).

## Unduh seluruh data

| Berkas | Isi |
| --- | --- |
| `download/provinces.csv` · `.json` | provinsi |
| `download/regencies.csv` · `.json` | kabupaten/kota |
| `download/districts.csv` · `.json` | kecamatan |
| `download/villages.csv` · `.json` | desa/kelurahan, berikut kode pos |
| `download/islands.csv` · `.json` | pulau |
| `download/meta.csv` | ibu kota, koordinat, elevasi, zona waktu, luas, penduduk |
| `download/changes.csv` · `.json` | pemetaan kode 2022 ke kode sekarang |
| `download/nested.json` | seluruh hierarki dalam satu berkas bersarang |
| `download/wilayah.sql` | skema dan isi tabel untuk MySQL, MariaDB, PostgreSQL, atau SQLite |

## Membuat klien otomatis

Spesifikasi OpenAPI 3.1 tersedia di
`https://alfana.github.io/data-wilayah-indonesia/openapi.yaml`, lengkap dengan
25 endpoint dan JSON Schema untuk setiap bentuk data. Dengan itu klien untuk
bahasa apa pun bisa dibuat tanpa menulis tipe satu per satu.

```bash
# Contoh dengan openapi-generator
openapi-generator-cli generate \
  -i https://alfana.github.io/data-wilayah-indonesia/openapi.yaml \
  -g python -o ./klien-wilayah
```

Skema juga bisa dipakai sendiri untuk memvalidasi data yang masuk ke sistem
Anda, misalnya dengan `ajv` di JavaScript atau `jsonschema` di Python.
`npm run check-schema` memastikan keluaran di `dist/` benar-benar sesuai skema
yang diterbitkan — seluruh 118.606 baris diperiksa, bukan sekadar contoh.

## Batas wilayah

Batas provinsi dan kabupaten/kota tersedia sebagai GeoJSON, siap dipakai
langsung oleh Leaflet, MapLibre, Mapbox GL, OpenLayers, maupun `d3-geo`.

```js
const res = await fetch('https://alfana.github.io/data-wilayah-indonesia/api/boundaries/provinces.geojson');
L.geoJSON(await res.json()).addTo(peta);
```

Setiap `Feature` membawa `code`, `id`, `name`, serta `latitude` dan `longitude`
titik pusatnya, sehingga peta bisa langsung diberi label tanpa memanggil
endpoint lain.

Geometrinya disederhanakan dengan algoritme Douglas–Peucker pada toleransi
0,0005 derajat, kira-kira 55 meter di garis khatulistiwa, dan koordinatnya
dibulatkan ke lima angka di belakang koma. Hasilnya 1,22 MB untuk seluruh
provinsi dan 2,25 MB untuk seluruh kabupaten/kota — cukup halus untuk peta web,
tetapi **jangan dipakai untuk pengukuran luas, sengketa batas, atau keperluan
hukum.** Untuk itu ambil geometri penuh dari
[cahyadsn/wilayah_boundaries](https://github.com/cahyadsn/wilayah_boundaries)
atau dari Badan Informasi Geospasial.

Batas kecamatan dan desa tidak disertakan. Di sumber hulu ukurannya lebih dari
100 MB, terlalu besar untuk disajikan lewat GitHub Pages.

Perhatikan urutan koordinat. GeoJSON memakai `[bujur, lintang]`, sedangkan data
hulu memakai `[lintang, bujur]`; penukarannya sudah dilakukan di sini, tetapi
`L.marker` pada Leaflet tetap meminta `[lintang, bujur]`.

## Migrasi dari kode 2022

Basis data yang masih memakai kode Kepmendagri 2022 bisa dipetakan ke kode
yang berlaku sekarang lewat `api/changes.json` atau `download/changes.csv`.
Baris yang tidak berubah sama sekali tidak dicantumkan.

| Status | Jumlah | Arti |
| --- | ---: | --- |
| tidak dicantumkan | 82.226 | kode dan nama sama persis, tidak perlu tindakan |
| `reformatted` | 587 | hanya cara penulisannya berubah, misalnya `KAB. ACEH SELATAN` menjadi `Kabupaten Aceh Selatan` |
| `renamed` | 2.104 | kode tetap, nama benar-benar diganti |
| `moved` | 6.104 | kode berganti, wilayahnya sama |
| `removed` | 260 | tidak ada lagi penerusnya di data sekarang |
| `added` | 578 | wilayah baru, tidak ada pada 2022 |

Kolom `confidence` menentukan seberapa jauh baris itu boleh dipercaya:

- `exact` berarti kesimpulannya diambil dari kode itu sendiri, bukan dugaan.
- `by_name` berarti kode lama dan kode baru dipasangkan karena namanya sama,
  bukan karena ada dokumen resmi yang menyatakannya. **Periksa sendiri sebelum
  dipakai untuk migrasi data produksi.**

Setiap baris juga membawa `note` (Indonesia), `note_en` (Inggris), dan
`note_code`. Cocokkan pada `note_code`, jangan pada kalimatnya: kalimatnya bisa
diperbaiki susunannya, kodenya tidak.

| `note_code` | Artinya |
| --- | --- |
| `matched_by_name_same_parent` | dicocokkan lewat nama di bawah induk yang sama, bukan lewat kode |
| `matched_by_unique_name_nationwide` | pindah induk; dicocokkan lewat nama yang unik di seluruh Indonesia pada tingkat ini |
| `ambiguous_successors` | lebih dari satu calon penerus bernama sama, tidak dipastikan |

Sebagian besar baris `moved` berasal dari pemekaran Papua, saat 26 kabupaten
dan kota berpindah dari Papua dan Papua Barat ke Papua Selatan, Papua Tengah,
Papua Pegunungan, dan Papua Barat Daya. Kecamatan dan desa di bawahnya ikut
berpindah, dan dipetakan bertingkat mengikuti induknya.

Pencocokan lewat nama hanya diterima bila namanya unik pada tingkat itu.
Lintas provinsi hanya diizinkan menuju provinsi hasil pemekaran, supaya satu
nama desa yang kebetulan unik tidak dipasangkan ke ujung Indonesia yang lain.

Contoh: tiga desa di Kabupaten Karo yang terdampak erupsi Sinabung —
Sukameriah, Simacem, dan Bekerah — berpindah kecamatan, sehingga kodenya
berubah meski desanya tetap ada.

## Dipasang, bukan dipanggil

Bila aplikasi Anda harus bekerja tanpa internet, datanya bisa ikut terpasang.

```bash
npm install @alfana/wilayah-indonesia
```

```js
const wilayah = require('@alfana/wilayah-indonesia');
wilayah.regencies('32');            // tanpa panggilan jaringan
wilayah.postalCode('3273011001');   // "40152"
```

```bash
composer require alfana/wilayah-indonesia
```

```php
use Alfana\Wilayah\Facades\Wilayah;
Wilayah::regencies('32');
```

Untuk Laravel tersedia migrasi lima tabel dan perintah `php artisan wilayah:seed`
bila Anda memerlukan relasi dan pencarian SQL. Rinciannya di
[`packages/npm`](packages/npm/README.md) dan [`packages/php`](packages/php/README.md).

Kedua paket belum diterbitkan ke npm maupun Packagist.

## Komponen siap pakai

Dropdown bertingkat untuk React, Vue 3, dan Flutter tersedia di
[`components/`](components/README.md), siap disalin ke proyek Anda. Ketiganya
sudah menangani pengosongan tingkat di bawah saat pilihan atas berubah,
pembatalan permintaan yang sudah tidak relevan, penyinggahan jawaban, dan kode
pos desa yang terpilih.

Teks antarmukanya bisa diganti ke bahasa Inggris lewat `lang="en"` pada React
dan Vue, atau `WilayahLabels.en` pada Flutter. Nama wilayah tidak ikut berubah.

## Menjalankan sendiri

Butuh Node.js 18 atau lebih baru. Tidak ada dependensi pihak ketiga sama sekali.

```bash
git clone https://github.com/Alfana/data-wilayah-indonesia.git
cd data-wilayah-indonesia

npm run fetch     # unduh dump SQL hulu ke .cache/
npm run import    # ubah menjadi CSV terkurasi di data/
npm run changes   # bandingkan dengan kode 2022, tulis data/changes.csv
npm run boundaries # unduh dan ubah batas wilayah menjadi GeoJSON
npm run check-schema # pastikan keluaran dist/ sesuai schema/
npm run validate  # periksa keutuhan data
npm run build     # susun dist/
npm run serve     # coba di http://localhost:8080
```

`npm run all` menjalankan unduh, impor, pemetaan kode, validasi, dan build sekaligus.

Folder `data/` berisi CSV yang dirawat dan ikut masuk repositori. Folder `.cache/` dan `dist/` dibuat ulang setiap saat, jadi keduanya diabaikan Git.

### Menerbitkan salinan sendiri

1. Fork repositori ini.
2. Di **Settings → Pages**, pilih Source **GitHub Actions**.
3. Jalankan workflow **Validasi dan terbitkan** dari tab Actions, atau dorong satu commit ke `main`.

Hasilnya terbit di `https://<nama-anda>.github.io/data-wilayah-indonesia/`. Jangan lupa mengganti alamat `base` di berkas contoh.

Isi `dist/` juga bisa diunggah apa adanya ke Netlify, Cloudflare Pages, Vercel, S3, atau nginx. Tidak ada kode sisi server yang perlu dijalankan.

## Ketelitian data

Data hulu tidak ditelan mentah-mentah. Setiap kali impor dijalankan:

- Nama wilayah dirapikan dari spasi berlebih. Ejaan dan kapitalisasi **tidak** diubah, karena itu wewenang Kemendagri.
- Setiap perubahan atas data hulu dicatat di [`data/corrections.json`](data/corrections.json), lengkap dengan nilai sebelum dan sesudahnya, supaya bisa ditinjau siapa saja.
- `npm run validate` memeriksa kode ganda, kecocokan `id` dengan `code`, keberadaan wilayah induk, penyarangan kode, kesesuaian `type` dengan nama dan kode urut, serta kewajaran koordinat terhadap batas geografis Indonesia. Pemeriksaan ini juga berjalan di CI dan menggagalkan build bila ada yang salah.

Sebuah workflow mingguan mengunduh ulang data hulu dan membuka pull request bila ada perubahan, sehingga pemutakhiran Kepmendagri tidak perlu ditunggu secara manual — dan tetap ditinjau manusia sebelum digabungkan.

### Menemukan data yang keliru?

Buka issue dengan formulir **Data keliru**: kode wilayahnya, nama yang tertulis sekarang, nama yang seharusnya, dan rujukan resminya. Lihat [CONTRIBUTING.md](CONTRIBUTING.md).

Untuk celah keamanan, jangan membuka issue umum — lihat [SECURITY.md](SECURITY.md). Ikut di sini berarti ikut menjaga [pedoman perilaku](CODE_OF_CONDUCT.md).

## Batasan yang perlu diketahui

- Metadata ibu kota, koordinat, elevasi, zona waktu, luas, dan penduduk hanya tersedia untuk provinsi dan kabupaten/kota. Kecamatan dan desa belum punya.
- Data penduduk mengikuti rilis Ditjen Dukcapil semester II 2024, jadi bukan angka harian.
- Batas wilayah (polygon) tidak disertakan karena ukurannya puluhan megabita. Bila perlu, ambil dari sumber hulu.
- Kode pos tidak termasuk dalam Kepmendagri, jadi diambil dari sumber terpisah.

## Versi dan rilis

Dua hal di sini berubah dengan sebab yang berbeda, dan keduanya tidak dijadikan
satu angka.

**Bentuk API** — nama field, nama endpoint, dan artinya — mengikuti
[Semantic Versioning](https://semver.org/lang/id/). Angkanya ada di
`api/meta.json`. Sebuah field hanya dihapus atau berganti arti pada rilis MAYOR,
jadi aplikasi Anda boleh menyematkan MAYOR dan membiarkan MINOR naik.

**Isi data** tidak diberi nomor, melainkan tanggal dan dasar hukum, keduanya ada
di `api/meta.json` sebagai `generated_at` dan `legal_basis`. Desa yang berganti
nama karena Kepmendagri baru **bukan** perubahan MAYOR: bentuknya sama persis,
isinya yang mengikuti negara. Setiap perubahan semacam itu bisa ditelusuri lewat
`api/changes.json`.

Setiap rilis ditandai dan dicatat di [CHANGELOG.md](CHANGELOG.md). Berkas unduhan
dan satu arsip berisi seluruh API statis dilampirkan pada
[halaman rilis](https://github.com/Alfana/data-wilayah-indonesia/releases), jadi
isinya bisa dipakai sebagai titik tetap yang tidak pernah bergeser — berbeda
dengan alamat GitHub Pages, yang selalu menyajikan yang terbaru.

## Kredit dan lisensi

Kode dalam repositori ini berlisensi [MIT](LICENSE).

Data kode wilayah bersumber dari Kementerian Dalam Negeri Republik Indonesia, diambil melalui [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah) yang juga berlisensi MIT. Luas wilayah bersumber dari Badan Informasi Geospasial, dan jumlah penduduk dari Ditjen Dukcapil. Keterangan hak cipta lengkap ada di [NOTICE](NOTICE).

Susunan endpoint mengikuti pola yang diperkenalkan [emsifa/api-wilayah-indonesia](https://github.com/emsifa/api-wilayah-indonesia), supaya aplikasi yang sudah memakai pola itu bisa berpindah tanpa menulis ulang pemanggilannya.
