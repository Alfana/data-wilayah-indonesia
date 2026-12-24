/**
 * Dropdown wilayah bertingkat untuk React.
 *
 * Tanpa dependensi selain React, tanpa pustaka gaya apa pun — setiap elemen
 * menerima className sendiri supaya mudah disesuaikan dengan Tailwind, CSS
 * Modules, atau apa pun yang Anda pakai.
 *
 *   <WilayahPicker onChange={(nilai) => console.log(nilai)} />
 */

import React from 'react';
import { useWilayah } from './useWilayah';

function Pilihan({ label, value, rows, loading, error, disabled, onChange, className, id }) {
  const kosong = loading ? 'Memuat ...' : `Pilih ${label.toLowerCase()}`;

  return (
    <div className={className?.field}>
      <label className={className?.label} htmlFor={id}>
        {label}
      </label>
      <select
        id={id}
        className={className?.select}
        value={value}
        disabled={disabled || loading || rows.length === 0}
        onChange={(event) => onChange(event.target.value)}
      >
        <option value="">{kosong}</option>
        {rows.map((row) => (
          <option key={row.id} value={row.id}>
            {row.name}
          </option>
        ))}
      </select>
      {error && (
        <p className={className?.error} role="alert">
          Gagal memuat {label.toLowerCase()}: {error.message}
        </p>
      )}
    </div>
  );
}

export function WilayahPicker({
  base,
  withVillages = true,
  onChange,
  className = {},
  idPrefix = 'wilayah',
}) {
  const w = useWilayah({ base, withVillages });

  // Memberi tahu induk setiap kali pilihan berubah, lengkap dengan objek
  // terpilihnya, bukan hanya kodenya.
  React.useEffect(() => {
    onChange?.({ ...w.value, selected: w.selected, postalCode: w.postalCode });
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [w.value.provinceId, w.value.regencyId, w.value.districtId, w.value.villageId]);

  return (
    <div className={className.root}>
      <Pilihan
        id={`${idPrefix}-provinsi`}
        label="Provinsi"
        value={w.value.provinceId}
        rows={w.provinces.rows}
        loading={w.provinces.loading}
        error={w.provinces.error}
        onChange={w.setProvinceId}
        className={className}
      />
      <Pilihan
        id={`${idPrefix}-kabupaten`}
        label="Kabupaten/kota"
        value={w.value.regencyId}
        rows={w.regencies.rows}
        loading={w.regencies.loading}
        error={w.regencies.error}
        disabled={!w.value.provinceId}
        onChange={w.setRegencyId}
        className={className}
      />
      <Pilihan
        id={`${idPrefix}-kecamatan`}
        label="Kecamatan"
        value={w.value.districtId}
        rows={w.districts.rows}
        loading={w.districts.loading}
        error={w.districts.error}
        disabled={!w.value.regencyId}
        onChange={w.setDistrictId}
        className={className}
      />
      {withVillages && (
        <Pilihan
          id={`${idPrefix}-desa`}
          label="Desa/kelurahan"
          value={w.value.villageId}
          rows={w.villages.rows}
          loading={w.villages.loading}
          error={w.villages.error}
          disabled={!w.value.districtId}
          onChange={w.setVillageId}
          className={className}
        />
      )}
      {w.postalCode && (
        <p className={className.postal}>
          Kode pos: <strong>{w.postalCode}</strong>
        </p>
      )}
    </div>
  );
}

export default WilayahPicker;
