/**
 * Cascading Indonesian area dropdown for React.
 * Dropdown wilayah bertingkat untuk React.
 *
 * No dependency besides React and no styling library — every element takes
 * its own className, so it fits Tailwind, CSS Modules, or whatever you use.
 *
 *   <WilayahPicker onChange={(value) => console.log(value)} />
 *   <WilayahPicker lang="en" />
 *   <WilayahPicker labels={{ province: 'State', ... }} />
 *
 * Interface text follows `lang`, which defaults to Indonesian because the
 * people filling in an Indonesian address form usually read Indonesian. Area
 * names themselves always stay as published, in Indonesian, whatever `lang`
 * says. Pass `labels` to override any individual string.
 */

import React from 'react';
import { useWilayah } from './useWilayah';

export const LABELS = {
  id: {
    province: 'Provinsi',
    regency: 'Kabupaten/kota',
    district: 'Kecamatan',
    village: 'Desa/kelurahan',
    loading: 'Memuat ...',
    // %s diisi nama tingkat wilayah dalam huruf kecil.
    choose: 'Pilih %s',
    failed: 'Gagal memuat %s',
    postalCode: 'Kode pos',
  },
  en: {
    province: 'Province',
    regency: 'Regency/city',
    district: 'District',
    village: 'Village/urban village',
    loading: 'Loading ...',
    choose: 'Select %s',
    failed: 'Could not load %s',
    postalCode: 'Postal code',
  },
};

function Pilihan({ label, t, value, rows, loading, error, disabled, onChange, className, id }) {
  const kosong = loading ? t.loading : t.choose.replace('%s', label.toLowerCase());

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
          {t.failed.replace('%s', label.toLowerCase())}: {error.message}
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
  lang = 'id',
  labels,
}) {
  const w = useWilayah({ base, withVillages });
  const t = { ...(LABELS[lang] ?? LABELS.id), ...labels };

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
        label={t.province}
        t={t}
        value={w.value.provinceId}
        rows={w.provinces.rows}
        loading={w.provinces.loading}
        error={w.provinces.error}
        onChange={w.setProvinceId}
        className={className}
      />
      <Pilihan
        id={`${idPrefix}-kabupaten`}
        label={t.regency}
        t={t}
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
        label={t.district}
        t={t}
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
          label={t.village}
          t={t}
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
          {t.postalCode}: <strong>{w.postalCode}</strong>
        </p>
      )}
    </div>
  );
}

export default WilayahPicker;
