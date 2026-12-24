/**
 * JavaScript / Node.js 18+ — tanpa dependensi.
 * Jalankan: node examples/javascript.js
 */

const BASE = 'https://alfana.github.io/data-wilayah-indonesia/';

const get = async (path) => {
  const res = await fetch(BASE + path);
  if (!res.ok) throw new Error(`${path} menjawab HTTP ${res.status}`);
  return res.json();
};

const provinces = () => get('api/provinces.json');
const regencies = (provinceId) => get(`api/regencies/${provinceId}.json`);
const districts = (regencyId) => get(`api/districts/${regencyId}.json`);
const villages = (districtId) => get(`api/villages/${districtId}.json`);

async function main() {
  const list = await provinces();
  console.log(`${list.length} provinsi`);

  const jabar = list.find((p) => p.name === 'Jawa Barat');
  const kota = await regencies(jabar.id);
  console.log(`${jabar.name}: ${kota.length} kabupaten/kota`);

  const bandung = kota.find((r) => r.name === 'Kota Bandung');
  const kec = await districts(bandung.id);
  console.log(`${bandung.name}: ${kec.length} kecamatan`);

  const kel = await villages(kec[0].id);
  console.log(`${kec[0].name}: ${kel.map((v) => v.name).join(', ')}`);
}

main().catch((err) => {
  console.error(err.message);
  process.exit(1);
});
