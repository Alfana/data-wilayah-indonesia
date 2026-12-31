# Keamanan

*Bahasa Indonesia · [English below](#security-policy)*

## Versi yang didukung

Yang didukung hanyalah isi `main` dan API yang sedang terbit di <https://alfana.github.io/data-wilayah-indonesia/>. Tidak ada cabang rilis lama yang dirawat.

## Melaporkan celah

**Jangan membuka issue biasa untuk celah keamanan.** Issue terlihat umum sejak detik pertama.

Buka [laporan privat](https://github.com/Alfana/data-wilayah-indonesia/security/advisories/new) lewat GitHub Security Advisories. Hanya pengelola yang bisa melihatnya.

Sertakan: berkas atau endpoint yang terdampak, langkah untuk menimbulkannya kembali, dan dampaknya. Bila Anda punya usulan perbaikan, cantumkan.

Jawaban pertama dalam 7 hari. Setelah perbaikan terbit, advisory-nya dibuka untuk umum dan nama Anda dicantumkan, kecuali Anda minta tidak.

## Yang termasuk celah di sini

Proyek ini tidak punya peladen, tidak punya pengguna, dan tidak menyimpan apa pun. Jadi bentuk celahnya tidak seperti aplikasi biasa:

- **Injeksi lewat data.** Nilai dari data hulu yang lolos sampai ke keluaran dan bisa dieksekusi di sisi pemakai — misalnya awalan rumus pada CSV (`=`, `+`, `-`, `@`, tab, carriage return) yang akan dijalankan Excel saat berkas dibuka, atau HTML yang lolos ke halaman demo.
- **Rantai pasok.** Sesuatu yang membuat `npm run all` atau workflow mengeksekusi kode dari sumber yang tidak tepercaya, termasuk `npm run fetch` yang mengunduh dump hulu.
- **Hak workflow.** Setelan GitHub Actions yang memberi token lebih dari yang diperlukan, atau langkah yang bisa disusupi lewat isi pull request dari fork.
- **Berkas yang disajikan.** Apa pun di `dist/` yang bisa menyalahgunakan peramban pengunjung.

`scripts/validate.js` sudah memeriksa awalan rumus dan karakter terlarang pada setiap kolom teks. Bila Anda menemukan jalan yang melewatinya, itu laporan yang kami tunggu.

## Yang bukan celah

- **Data yang keliru.** Nama atau kode yang salah adalah bug data. Buka issue biasa dengan rujukan resminya.
- **Ketidakakuratan batas wilayah.** Geometrinya memang disederhanakan; lihat README.
- **Tidak ada pembatasan permintaan.** Memang disengaja. API ini statis dan disajikan GitHub Pages.
- **Berkas tersaji tanpa autentikasi.** Seluruh data ini memang publik.

---

# Security policy

## Supported versions

Only the contents of `main` and the API currently published at <https://alfana.github.io/data-wilayah-indonesia/> are supported. No older release branch is maintained.

## Reporting a vulnerability

**Do not open a normal issue for a security problem.** Issues are public from the first second.

Open a [private report](https://github.com/Alfana/data-wilayah-indonesia/security/advisories/new) through GitHub Security Advisories. Only maintainers can see it.

Include the affected file or endpoint, the steps to reproduce it, and the impact. If you have a suggested fix, say so.

First response within 7 days. Once a fix ships, the advisory is published and you are credited, unless you ask otherwise.

## What counts as a vulnerability here

This project has no server, no users, and stores nothing. So its vulnerabilities do not look like an ordinary application's:

- **Injection through the data.** A value from upstream that reaches the output and can execute on the consumer's side — a formula prefix in CSV (`=`, `+`, `-`, `@`, tab, carriage return) that Excel runs when the file is opened, say, or HTML reaching the demo page.
- **Supply chain.** Anything that makes `npm run all` or a workflow execute code from an untrusted source, including the upstream dumps that `npm run fetch` downloads.
- **Workflow privileges.** A GitHub Actions setting granting the token more than it needs, or a step that can be influenced by the contents of a pull request from a fork.
- **Served files.** Anything in `dist/` that could abuse a visitor's browser.

`scripts/validate.js` already checks every text column for formula prefixes and forbidden characters. If you find a way past it, that is the report we want.

## What is not a vulnerability

- **Wrong data.** A wrong name or code is a data bug. Open a normal issue with an official reference.
- **Imprecise boundaries.** The geometry is simplified on purpose; see the README.
- **No rate limiting.** Deliberate. The API is static and served by GitHub Pages.
- **Files served without authentication.** All of this data is public by design.
