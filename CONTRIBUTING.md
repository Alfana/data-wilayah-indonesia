# Ikut berkontribusi

Terima kasih sudah mau membantu. Proyek ini kecil dan sengaja dibuat sederhana, jadi alurnya singkat.

## Melaporkan data yang keliru

Ini kontribusi yang paling berharga. Satu nama desa yang salah bisa menyesatkan ribuan pemakai.

Buka issue dan sertakan:

1. **Kode wilayahnya**, misalnya `32.73.01.1001`.
2. **Yang tertulis sekarang** di data ini.
3. **Yang seharusnya.**
4. **Rujukan resminya** — Keputusan Menteri Dalam Negeri, peraturan daerah, atau laman resmi pemerintah daerah. Tangkapan layar Google Maps atau Wikipedia belum cukup, karena data ini harus bisa dipertanggungjawabkan terhadap dokumen negara.

Perlu diingat, data di sini mengikuti Kepmendagri. Bila nama di lapangan berbeda dengan Kepmendagri, yang dipakai tetap Kepmendagri, dan perbedaannya bisa dicatat di issue sebagai keterangan.

## Mengusulkan perubahan kode

```bash
git clone https://github.com/Alfana/data-wilayah-indonesia.git
cd data-wilayah-indonesia
npm run all        # impor, validasi, build
npm run serve      # coba di http://localhost:8080
```

Tidak ada dependensi pihak ketiga, dan sebaiknya tetap begitu. Node.js 18 ke atas sudah cukup.

Sebelum membuka pull request, pastikan `npm run validate` lolos. CI akan menjalankannya lagi dan menggagalkan build bila ada kesalahan.

### Yang diterima dengan senang hati

- Contoh pemakaian untuk bahasa atau framework lain di `examples/`.
- Perbaikan dokumentasi, termasuk memperjelas kalimat yang membingungkan.
- Pemeriksaan tambahan di `scripts/validate.js`.
- Format ekspor baru di `scripts/build.js`, selama tidak menambah dependensi.

### Yang sebaiknya didiskusikan dulu lewat issue

- Mengubah bentuk jawaban endpoint yang sudah ada, karena akan merusak aplikasi orang lain.
- Menambah data dari sumber baru. Sumbernya harus jelas, lisensinya harus memungkinkan distribusi ulang, dan harus dicatat di `NOTICE` serta `data/sources.json`.

## Menyunting data secara langsung

Jangan menyunting `data/*.csv` dengan tangan. Berkas itu dibangkitkan dari dump hulu oleh `npm run import`, jadi suntingan manual akan hilang pada impor berikutnya.

Bila sebuah koreksi memang perlu dipertahankan, tambahkan sebagai aturan di `scripts/import.js` agar ikut tercatat di `data/corrections.json` dan bertahan setiap kali data hulu diperbarui.

## Gaya penulisan

- Komentar, pesan commit, dan dokumentasi ditulis dalam bahasa Indonesia.
- Nama berkas, kolom, dan field JSON ditulis dalam bahasa Inggris, mengikuti kebiasaan umum di API publik.
- Pesan commit singkat dan menjelaskan maksud, bukan hanya berkas yang disentuh. Contoh: `data: perbaiki nama Kota Administrasi Jakarta Utara`.
