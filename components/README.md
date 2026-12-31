# Komponen siap pakai

Dropdown wilayah bertingkat untuk React, Vue 3, dan Flutter. Semuanya memanggil
API statis di <https://alfana.github.io/data-wilayah-indonesia/>, jadi tidak ada
kunci API dan tidak ada batas permintaan.

Berkas di sini **disalin**, bukan dipasang lewat package manager. Dengan begitu
Anda bebas mengubah tampilan dan perilakunya tanpa menunggu rilis siapa pun.

Ketiganya menangani hal yang sama, yang biasanya baru terasa setelah
dipakai sungguhan:

- memilih ulang provinsi mengosongkan kabupaten, kecamatan, dan desa di
  bawahnya, sehingga tidak tersisa pilihan dari wilayah yang sudah diganti;
- jawaban yang datang terlambat diabaikan, sehingga memilih cepat berturut-turut
  tidak membuat daftar terisi data yang salah;
- jawaban disinggahkan di memori, jadi membuka provinsi yang sama dua kali tidak
  memanggil jaringan dua kali;
- kode pos desa yang dipilih langsung tersedia, tanpa permintaan tambahan.

## React

Perlu React 16.8 atau lebih baru. Tidak ada dependensi lain.

```jsx
import WilayahPicker from './WilayahPicker';

<WilayahPicker
  onChange={({ selected, postalCode }) => {
    console.log(selected.province?.name, postalCode);
  }}
/>
```

Tanpa tampilan bawaan, pakai hook-nya langsung:

```jsx
import { useWilayah } from './useWilayah';

const w = useWilayah();
// w.provinces.rows, w.setProvinceId, w.selected, w.postalCode
```

Setiap elemen menerima `className` sendiri, jadi Tailwind, CSS Modules, atau
pustaka komponen apa pun bisa dipasang tanpa mengubah logikanya:

```jsx
<WilayahPicker className={{ root: 'grid gap-4', select: 'border rounded p-2' }} />
```

## Vue 3

```vue
<script setup>
import WilayahPicker from './WilayahPicker.vue';
</script>

<template>
  <WilayahPicker @change="(nilai) => console.log(nilai.postalCode)" />
</template>
```

Atau hanya composable-nya:

```js
import { useWilayah } from './useWilayah';

const { provinceId, provinces, selected, postalCode } = useWilayah();
```

## Flutter

Perlu paket `http`:

```yaml
dependencies:
  http: ^1.2.0
```

```dart
WilayahPicker(
  onChanged: (pilihan) {
    if (pilihan.isComplete) {
      debugPrint('${pilihan.village!.name} — ${pilihan.postalCode}');
    }
  },
)
```

`WilayahApi` bisa dipakai sendiri tanpa widget, dan menerima `http.Client`
buatan Anda sendiri sehingga mudah diuji:

```dart
final api = WilayahApi();
final provinsi = await api.provinces();
```

## Bahasa antarmuka

Teks antarmuka ketiganya bisa diganti ke bahasa Inggris. Nama wilayah sendiri
tidak pernah diterjemahkan: ia selalu tampil sebagaimana diterbitkan.

Bawaannya bahasa Indonesia, karena orang yang mengisi formulir alamat Indonesia
hampir selalu membaca bahasa Indonesia. Ganti bila pengguna Anda bukan.

```jsx
<WilayahPicker lang="en" />
<WilayahPicker labels={{ province: 'State', postalCode: 'ZIP' }} />
```

```vue
<WilayahPicker lang="en" />
<WilayahPicker :labels="{ province: 'State' }" />
```

```dart
WilayahPicker(labels: WilayahLabels.en)
```

Untuk bahasa lain, susun sendiri daftar labelnya. Pada React dan Vue, `labels`
ditimpakan di atas bahasa yang dipilih, jadi Anda cukup menyebut yang berbeda.
Pada Flutter, buat satu `WilayahLabels` utuh.

## Memakai salinan sendiri

Ketiganya menerima alamat dasar lain, misalnya bila Anda menerbitkan salinan
sendiri atau menyajikannya dari peladen internal:

```jsx
<WilayahPicker base="https://wilayah.contoh.id" />
```

```dart
WilayahPicker(base: 'https://wilayah.contoh.id')
```

## Tanpa jaringan sama sekali

Bila aplikasi Anda harus bekerja tanpa internet, pakai paket npm
`@alfana/wilayah-indonesia` atau paket Composer `alfana/wilayah-indonesia`,
yang membawa seluruh datanya sendiri.
