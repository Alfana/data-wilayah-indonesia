/**
 * Composable Vue 3 untuk dropdown wilayah bertingkat.
 *
 * Tanpa dependensi selain Vue. Salin berkas ini ke proyek Anda.
 */

import { computed, ref, watch } from 'vue';

const BASE_DEFAULT = 'https://alfana.github.io/data-wilayah-indonesia';

const singgahan = new Map();

async function ambil(url, signal) {
  if (singgahan.has(url)) return singgahan.get(url);

  const res = await fetch(url, { signal });
  if (!res.ok) throw new Error(`${url} menjawab HTTP ${res.status}`);
  const data = await res.json();
  singgahan.set(url, data);
  return data;
}

/** Memuat ulang setiap kali alamatnya berubah, membatalkan yang lama. */
function useDaftar(urlRef) {
  const rows = ref([]);
  const loading = ref(false);
  const error = ref(null);
  let kontrol = null;

  watch(
    urlRef,
    (url) => {
      kontrol?.abort();

      if (!url) {
        rows.value = [];
        error.value = null;
        loading.value = false;
        return;
      }

      kontrol = new AbortController();
      const milikKita = kontrol;
      loading.value = true;
      error.value = null;

      ambil(url, milikKita.signal)
        .then((data) => {
          if (!milikKita.signal.aborted) rows.value = data;
        })
        .catch((err) => {
          // Pembatalan terjadi karena pilihan berubah, bukan karena gagal.
          if (err.name !== 'AbortError') error.value = err;
        })
        .finally(() => {
          if (!milikKita.signal.aborted) loading.value = false;
        });
    },
    { immediate: true }
  );

  return { rows, loading, error };
}

export function useWilayah(opsi = {}) {
  const base = (opsi.base ?? BASE_DEFAULT).replace(/\/$/, '');
  const pakaiDesa = opsi.withVillages ?? true;

  const provinceId = ref('');
  const regencyId = ref('');
  const districtId = ref('');
  const villageId = ref('');

  const provinces = useDaftar(computed(() => `${base}/api/provinces.json`));
  const regencies = useDaftar(
    computed(() => (provinceId.value ? `${base}/api/regencies/${provinceId.value}.json` : null))
  );
  const districts = useDaftar(
    computed(() => (regencyId.value ? `${base}/api/districts/${regencyId.value}.json` : null))
  );
  const villages = useDaftar(
    computed(() =>
      pakaiDesa && districtId.value ? `${base}/api/villages/${districtId.value}.json` : null
    )
  );

  // Memilih ulang di tingkat atas mengosongkan tingkat di bawahnya.
  watch(provinceId, () => {
    regencyId.value = '';
    districtId.value = '';
    villageId.value = '';
  });
  watch(regencyId, () => {
    districtId.value = '';
    villageId.value = '';
  });
  watch(districtId, () => {
    villageId.value = '';
  });

  const cari = (rows, id) => rows.find((row) => row.id === id) ?? null;

  const selected = computed(() => ({
    province: cari(provinces.rows.value, provinceId.value),
    regency: cari(regencies.rows.value, regencyId.value),
    district: cari(districts.rows.value, districtId.value),
    village: cari(villages.rows.value, villageId.value),
  }));

  const postalCode = computed(() => selected.value.village?.postal_code ?? null);

  return {
    provinceId,
    regencyId,
    districtId,
    villageId,
    provinces,
    regencies,
    districts,
    villages,
    selected,
    postalCode,
  };
}

export default useWilayah;
