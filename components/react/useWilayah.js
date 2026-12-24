/**
 * Hook React untuk dropdown wilayah bertingkat.
 *
 * Tanpa dependensi selain React. Salin berkas ini ke proyek Anda.
 *
 * Setiap jawaban disinggahkan di memori, jadi memilih provinsi yang sama dua
 * kali tidak memanggil jaringan dua kali. Permintaan yang sudah tidak relevan
 * dibatalkan, sehingga jawaban yang datang terlambat tidak menimpa pilihan
 * yang lebih baru.
 */

import { useCallback, useEffect, useRef, useState } from 'react';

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

/**
 * @param {string | null} url Alamat yang dimuat, atau null bila belum saatnya.
 */
function useDaftar(url) {
  const [rows, setRows] = useState([]);
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState(null);

  useEffect(() => {
    if (!url) {
      setRows([]);
      setError(null);
      return;
    }

    const kontrol = new AbortController();
    setLoading(true);
    setError(null);

    ambil(url, kontrol.signal)
      .then((data) => setRows(data))
      .catch((err) => {
        // Pembatalan bukan kesalahan: itu terjadi karena pilihan sudah berubah.
        if (err.name !== 'AbortError') setError(err);
      })
      .finally(() => {
        if (!kontrol.signal.aborted) setLoading(false);
      });

    return () => kontrol.abort();
  }, [url]);

  return { rows, loading, error };
}

/**
 * @param {{ base?: string, withVillages?: boolean }} [opsi]
 */
export function useWilayah(opsi = {}) {
  const base = (opsi.base ?? BASE_DEFAULT).replace(/\/$/, '');
  const pakaiDesa = opsi.withVillages ?? true;

  const [provinceId, setProvinceId] = useState('');
  const [regencyId, setRegencyId] = useState('');
  const [districtId, setDistrictId] = useState('');
  const [villageId, setVillageId] = useState('');

  const provinces = useDaftar(`${base}/api/provinces.json`);
  const regencies = useDaftar(provinceId ? `${base}/api/regencies/${provinceId}.json` : null);
  const districts = useDaftar(regencyId ? `${base}/api/districts/${regencyId}.json` : null);
  const villages = useDaftar(
    pakaiDesa && districtId ? `${base}/api/villages/${districtId}.json` : null
  );

  // Memilih ulang di tingkat atas harus mengosongkan tingkat di bawahnya,
  // supaya tidak tersisa kecamatan dari kabupaten yang sudah tidak dipilih.
  const pilihProvinsi = useCallback((id) => {
    setProvinceId(id);
    setRegencyId('');
    setDistrictId('');
    setVillageId('');
  }, []);

  const pilihKabupaten = useCallback((id) => {
    setRegencyId(id);
    setDistrictId('');
    setVillageId('');
  }, []);

  const pilihKecamatan = useCallback((id) => {
    setDistrictId(id);
    setVillageId('');
  }, []);

  const cari = useCallback(
    (rows, id) => rows.find((row) => row.id === id) ?? null,
    []
  );

  const desaTerpilih = cari(villages.rows, villageId);

  return {
    provinces,
    regencies,
    districts,
    villages,
    value: { provinceId, regencyId, districtId, villageId },
    selected: {
      province: cari(provinces.rows, provinceId),
      regency: cari(regencies.rows, regencyId),
      district: cari(districts.rows, districtId),
      village: desaTerpilih,
    },
    /** Kode pos desa yang dipilih, bila ada. */
    postalCode: desaTerpilih?.postal_code ?? null,
    setProvinceId: pilihProvinsi,
    setRegencyId: pilihKabupaten,
    setDistrictId: pilihKecamatan,
    setVillageId,
  };
}

export default useWilayah;
