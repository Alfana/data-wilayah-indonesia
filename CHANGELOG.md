# Catatan perubahan / Changelog

Bentuknya mengikuti [Keep a Changelog](https://keepachangelog.com/id/1.1.0/).

## Dua hal yang berubah, dua hal yang berbeda

Proyek ini memuat dua hal yang berubah dengan sebab yang sama sekali berbeda, dan keduanya tidak boleh dijejalkan ke satu angka.

**Bentuk API** diberi nomor [Semantic Versioning](https://semver.org/lang/id/), yaitu angka pada `package.json` dan `api/meta.json`:

| Bagian | Naik bila |
| --- | --- |
| **MAYOR** | sebuah field atau endpoint dihapus, berganti nama, atau berubah artinya — apa pun yang membuat aplikasi yang sudah jalan menjadi rusak |
| **MINOR** | ada field, endpoint, atau berkas baru, dan yang lama tetap bekerja seperti sebelumnya |
| **PATCH** | perbaikan bug, dokumentasi, atau pekerjaan rutin yang tidak mengubah bentuk apa pun |

**Isi data** tidak diberi nomor, melainkan tanggal dan dasar hukum, keduanya ada di `api/meta.json` sebagai `generated_at` dan `legal_basis`. Nama desa yang berubah karena Kepmendagri baru bukan perubahan MAYOR: bentuknya sama persis, isinya yang mengikuti negara. Perubahan isi semacam itu dicatat di sini sebagai **Data**, dan selalu dapat ditelusuri lewat `api/changes.json`.

Artinya sebuah aplikasi boleh menyematkan MAYOR dan membiarkan MINOR naik, tetapi **tidak** boleh menganggap isi datanya tetap. Yang tetap hanyalah bentuknya.

*Two things change here for entirely different reasons, and they must not share one number. The **shape** of the API follows Semantic Versioning: MAJOR when something is removed, renamed, or changes meaning; MINOR when something is added and the old still works; PATCH for fixes. The **contents** carry a date and a legal basis in `api/meta.json` instead. A village renamed by a new ministerial decree is not a breaking change — the shape is identical, the data simply follows the state. Pin the MAJOR; never assume the contents are frozen.*

---

## [1.2.0] — 2026-12-31

Rilis pertama yang ditandai. Versi sebelumnya ada di sejarah commit tetapi tidak pernah diberi tag, jadi tidak ada yang bisa mengambilnya sebagai titik tetap.

*First tagged release. Earlier versions exist in the commit history but were never tagged, so nothing could be pinned to them.*

### Ditambahkan / Added

- **Padanan bahasa Inggris pada nilai yang berbahasa Indonesia.** `type_en` pada kabupaten/kota dan desa, `status_en` pada pulau, serta `note_en` dan `note_code` pada data perubahan kode. Nilai aslinya tidak berubah: padanan itu istilah yang lazim, bukan padanan hukum.
- **Endpoint rincian membawa nama seluruh induknya.** `api/village/{id}.json` kini memuat `district_name`, `regency_name`, `regency_type`, `regency_type_en`, dan `province_name`, begitu pula rincian kecamatan, kabupaten/kota, dan pulau. Satu permintaan sudah cukup untuk menyusun alamat lengkap, tidak lagi empat yang saling menunggu. Endpoint daftar sengaja tetap ramping.
- **Indeks pencarian desa dan pulau.** `api/search-index/villages/{provinceId}.json` rata-rata 60 KB per provinsi, `api/search-index/villages.json` 2,2 MB untuk seluruh Indonesia, dan `api/search-index/islands.json`. Sebelumnya mencari nama desa di sisi klien mustahil tanpa mengunduh seluruh daftar.
- **Skema untuk bentuk rincian.** Lima berkas skema baru beserta dua untuk indeks pencarian. `api/province/{id}.json` dengan ibu kota, koordinat, dan penduduknya sebelumnya tidak pernah sekali pun diperiksa.
- **Pengujian otomatis**, 36 buah dengan `node:test`, tanpa dependensi. Dijalankan `npm test` dan oleh CI.
- **Dokumentasi bahasa Inggris**: `README.en.md` lengkap, deskripsi OpenAPI dan JSON Schema, serta pemilih bahasa pada halaman demo.
- **Teks antarmuka komponen bisa bahasa Inggris**: `lang="en"` pada React dan Vue, `WilayahLabels.en` pada Flutter.
- **`detail()` dan `ancestors()` pada paket npm**, bentuknya sama persis dengan endpoint rincian, supaya pemakai luring tidak tertinggal.
- **Berkas tata kelola**: `CODE_OF_CONDUCT.md`, `SECURITY.md`, tiga formulir issue, templat pull request, `CODEOWNERS`, dan Dependabot untuk action.

### Diperbaiki / Fixed

- **`i18n.translate` meloloskan properti bawaan `Object`.** Karena memakai `map[value]`, nilai seperti `constructor` dan `toString` ditemukan pada rantai prototipe dan diterima sebagai padanan yang sah alih-alih melempar. Ditemukan oleh pengujian yang baru ditambahkan.
- **Pemeriksaan data hulu membuka pull request kosong setiap minggu.** `data/corrections.json` menuliskan `generated_at` baru pada setiap impor, meski koreksinya sama persis, sehingga `git diff` selalu melaporkan perubahan. Stempel waktu kini dipertahankan bila isinya tidak berubah.
- **Workflow pemeriksaan data hulu gagal tanpa jejak** ketika GitHub menolak pembuatan pull request. Kini galatnya ditulis ke ringkasan langkah, lengkap dengan tautan membuat PR secara manual.
- **`scripts/validate.js` tidak memeriksa dua kolom baru.** `note_en` dan `note_code` lolos tanpa pemeriksaan awalan rumus lembar sebar. Keduanya kini diperiksa, dan kalimat pada `note` serta `note_en` wajib cocok dengan `note_code`.

### Diubah / Changed

- **OpenAPI tidak lagi menyusun ulang bentuk rincian dengan `allOf`**, melainkan menunjuk berkas skemanya langsung. Dua definisi untuk satu bentuk pasti berselisih suatu hari, dan yang dipakai build adalah berkasnya.
- **Pemeriksa skema** kini memahami `const`, `minItems`, `maxItems`, `prefixItems`, dan `items`.
- **Seluruh `actions/*` dinaikkan ke v5.**

---

## Sebelum 1.2.0 / Before 1.2.0

Tidak pernah diberi tag; disusun ulang di sini dari sejarah commit supaya perjalanannya tetap terbaca.

**1.1.0** — kode pos untuk setiap desa dan data 17.374 pulau; pemetaan kode Kepmendagri 2022 ke kode sekarang; batas provinsi dan kabupaten/kota sebagai GeoJSON; spesifikasi OpenAPI 3.1 dan JSON Schema; paket npm `@alfana/wilayah-indonesia` dan paket Composer `alfana/wilayah-indonesia`; komponen dropdown bertingkat untuk React, Vue 3, dan Flutter.

**1.0.0** — data dan API statis wilayah administrasi Indonesia sesuai Kepmendagri Nomor 300.2.2-2430 Tahun 2025, beserta pemeriksaan keutuhan data dan pengetatan masukan dari data hulu.

[1.2.0]: https://github.com/Alfana/data-wilayah-indonesia/releases/tag/v1.2.0
