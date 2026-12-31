# @alfana/wilayah-indonesia

Data wilayah administrasi Indonesia yang bekerja **tanpa jaringan**. Tidak ada
panggilan HTTP, tidak ada kunci API, tidak ada batas permintaan.

Sesuai Keputusan Menteri Dalam Negeri Nomor 300.2.2-2430 Tahun 2025.

| | |
| --- | ---: |
| Provinsi | 38 |
| Kabupaten/kota | 514 |
| Kecamatan | 7.285 |
| Desa/kelurahan | 83.762 |
| Pulau | 17.374 |

## Pasang

```bash
npm install @alfana/wilayah-indonesia
```

## Pakai

```js
const wilayah = require('@alfana/wilayah-indonesia');

wilayah.provinces();              // 38 provinsi
wilayah.regencies('32');          // kabupaten/kota di Jawa Barat
wilayah.districts('3273');        // kecamatan di Kota Bandung
wilayah.villages('327301');       // desa/kelurahan di satu kecamatan

wilayah.postalCode('3273011001'); // "40152"
wilayah.find('3273');             // { id, code, name, type, ... }

// Satu wilayah berikut nama seluruh induknya, sama bentuknya dengan yang
// dijawab endpoint api/village/{id}.json.
wilayah.detail('3273011001');
// { id: '3273011001', name: 'Sukarasa', type: 'KELURAHAN', postal_code: '40152',
//   district_name: 'Sukasari', regency_name: 'Kota Bandung', province_name: 'Jawa Barat', ... }

// Hanya induknya, dari yang terbesar. Kosong untuk provinsi.
wilayah.ancestors('3273011001').map((r) => r.name);
// [ 'Jawa Barat', 'Kota Bandung', 'Sukasari' ]
```

Modul ES juga didukung:

```js
import wilayah from '@alfana/wilayah-indonesia';
```

### Pencarian

```js
wilayah.search('bandung');
// [{ level: 'district', name: 'Bandung', ... }, ...]

wilayah.search('sukarasa', { levels: ['village'], limit: 5 });
```

Secara bawaan pencarian mencakup provinsi, kabupaten/kota, dan kecamatan.
Sertakan `'village'` atau `'island'` bila memang diperlukan — keduanya jauh
lebih besar.

### Pulau

```js
wilayah.islands({ provinceId: '11' });   // 369 pulau di Aceh
wilayah.islands({ regencyId: '1101' });
```

### Migrasi dari kode 2022

```js
wilayah.changes('91.01');
// { status: 'moved', new_code: '93.01', confidence: 'by_name', ... }
```

`confidence: 'by_name'` berarti pasangan itu disimpulkan dari kesamaan nama,
bukan dari dokumen resmi. Periksa sendiri sebelum dipakai memigrasikan data
produksi.

## Catatan unjuk kerja

Berkas data dimuat saat pertama dipakai, bukan saat modul diimpor. Program
yang hanya memerlukan daftar provinsi tidak ikut menanggung biaya membaca
83.762 desa.

Paketnya 1,8 MB terkompresi dan 19,6 MB setelah dibuka. Bila ukuran terpasang
lebih penting daripada kemandirian dari jaringan, pakailah API statis di
<https://alfana.github.io/data-wilayah-indonesia/> dan ambil hanya yang
diperlukan.

## Lisensi

MIT. Data bersumber dari [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah)
dan repositori terkaitnya, juga berlisensi MIT.

Repositori: <https://github.com/Alfana/data-wilayah-indonesia>
