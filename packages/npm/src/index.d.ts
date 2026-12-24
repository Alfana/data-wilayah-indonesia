/**
 * Tipe untuk @alfana/wilayah-indonesia.
 *
 * Bentuk datanya sama persis dengan API statis di
 * https://alfana.github.io/data-wilayah-indonesia/
 */

export type RegencyType = 'KABUPATEN' | 'KOTA';
export type VillageType = 'DESA' | 'KELURAHAN';
export type IslandStatus = 'BERPENGHUNI' | 'TIDAK BERPENGHUNI';
export type Level = 'province' | 'regency' | 'district' | 'village' | 'island';

export interface Province {
  id: string;
  code: string;
  name: string;
}

export interface Regency {
  id: string;
  code: string;
  province_id: string;
  province_code: string;
  name: string;
  type: RegencyType;
}

export interface District {
  id: string;
  code: string;
  regency_id: string;
  regency_code: string;
  name: string;
}

export interface Village {
  id: string;
  code: string;
  district_id: string;
  district_code: string;
  name: string;
  type: VillageType;
  /** Lima angka, atau null bila data hulu belum mencatatnya. */
  postal_code: string | null;
}

export interface Island {
  id: string;
  code: string;
  province_id: string;
  province_code: string;
  /** Null bila pulau tercatat di tingkat provinsi saja. */
  regency_id: string | null;
  regency_code: string | null;
  name: string;
  latitude: number | null;
  longitude: number | null;
  status: IslandStatus | null;
  area_km2: number | null;
  notes: string | null;
}

export interface Change {
  old_code: string | null;
  old_name: string | null;
  status: 'reformatted' | 'renamed' | 'moved' | 'removed' | 'added';
  new_code: string | null;
  new_id: string | null;
  new_name: string | null;
  /** `by_name` berarti dugaan berdasarkan kesamaan nama. Periksa sebelum dipakai. */
  confidence: 'exact' | 'by_name';
  note: string | null;
}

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
  counts: Record<string, number>;
  sources: Array<{ name: string; url: string; license: string; used_for: string }>;
}

export type SearchResult =
  | ({ level: 'province' } & Province)
  | ({ level: 'regency' } & Regency)
  | ({ level: 'district' } & District)
  | ({ level: 'village' } & Village)
  | ({ level: 'island' } & Island);

export function provinces(): Province[];
export function regencies(provinceId?: string): Regency[];
export function districts(regencyId?: string): District[];
export function villages(districtId?: string): Village[];
export function islands(filter?: { provinceId?: string; regencyId?: string }): Island[];

/** Mencari satu wilayah berdasarkan kode tanpa titik. Tingkatnya ditebak dari panjang kode. */
export function find(id: string): Province | Regency | District | Village | Island | null;

export function postalCode(villageId: string): string | null;

export function search(
  query: string,
  options?: { levels?: Level[]; limit?: number }
): SearchResult[];

export function changes(): Change[];
export function changes(oldCode: string): Change | null;

export function meta(): Meta;
