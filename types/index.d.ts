/**
 * Tipe TypeScript untuk Data Wilayah Indonesia.
 *
 * Salin berkas ini ke proyek Anda, atau rujuk langsung:
 *   import type { Province, Regency } from './types'
 */

/** Jenis kabupaten/kota menurut nomenklatur Kemendagri. */
export type RegencyType = 'KABUPATEN' | 'KOTA';

/** Jenis wilayah setingkat desa. Kelurahan berkode urut 1xxx, desa 2xxx. */
export type VillageType = 'DESA' | 'KELURAHAN';

/** Dipakai pada endpoint rincian provinsi dan kabupaten/kota. */
export interface RegionMeta {
  /** Nama ibu kota. Null bila tidak tercatat. */
  capital: string | null;
  /** Lintang titik pusat, derajat desimal. */
  latitude: number | null;
  /** Bujur titik pusat, derajat desimal. */
  longitude: number | null;
  /** Ketinggian ibu kota dari permukaan laut, meter. */
  elevation_m: number | null;
  /** Selisih zona waktu terhadap UTC dalam jam: 7 WIB, 8 WITA, 9 WIT. */
  timezone_utc_offset: number | null;
  /** Luas wilayah, kilometer persegi. */
  area_km2: number | null;
  /** Jumlah penduduk menurut Ditjen Dukcapil. */
  population: number | null;
}

export interface Province {
  /** Kode tanpa titik, dipakai pada alamat endpoint. Contoh: "32". */
  id: string;
  /** Kode resmi bertitik sesuai Kepmendagri. Contoh: "32". */
  code: string;
  name: string;
}

export interface Regency {
  /** Contoh: "3273". */
  id: string;
  /** Contoh: "32.73". */
  code: string;
  province_id: string;
  province_code: string;
  name: string;
  type: RegencyType;
}

export interface District {
  /** Contoh: "327301". */
  id: string;
  /** Contoh: "32.73.01". */
  code: string;
  regency_id: string;
  regency_code: string;
  name: string;
}

export interface Village {
  /** Contoh: "3273011001". */
  id: string;
  /** Contoh: "32.73.01.1001". */
  code: string;
  district_id: string;
  district_code: string;
  name: string;
  type: VillageType;
}

/** Jawaban endpoint api/province/{id}.json */
export type ProvinceDetail = Province & RegionMeta & { regencies_count: number };

/** Jawaban endpoint api/regency/{id}.json */
export type RegencyDetail = Regency & RegionMeta & { districts_count: number };

/** Jawaban endpoint api/district/{id}.json */
export type DistrictDetail = District & { villages_count: number };

/** Jawaban endpoint api/village/{id}.json */
export type VillageDetail = Village;

/** Jawaban endpoint api/search-index.json */
export interface SearchIndex {
  fields: ['id', 'name', 'level'];
  levels: Record<'1' | '2' | '3', 'province' | 'regency' | 'district'>;
  note: string;
  /** Setiap baris: [id, nama, level]. */
  rows: Array<[string, string, 1 | 2 | 3]>;
}

/** Jawaban endpoint api/meta.json */
export interface Meta {
  name: string;
  version: string;
  generated_at: string;
  legal_basis: {
    number: string;
    about: string;
    enacted_on: string;
    supersedes: string[];
  };
  counts: {
    provinces: number;
    regencies: number;
    regencies_kabupaten: number;
    regencies_kota: number;
    districts: number;
    villages: number;
    villages_desa: number;
    villages_kelurahan: number;
  };
  sources: Array<{
    name: string;
    url: string;
    license: string;
    used_for: string;
  }>;
}
