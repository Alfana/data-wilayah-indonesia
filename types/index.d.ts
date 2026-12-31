/**
 * TypeScript types for Data Wilayah Indonesia.
 *
 * Copy this file into your project, or reference it directly:
 *   import type { Province, Regency } from './types'
 *
 * Area names and the values of `type` and `status` stay in Indonesian,
 * because they are official terms from Kepmendagri rather than ordinary
 * words. Where a usable English label exists it is supplied alongside, in
 * `type_en` and `status_en`. Those are approximations, not legal
 * equivalents, so prefer the Indonesian value when citing official sources.
 *
 * The four administrative levels, largest first: provinsi (province),
 * kabupaten/kota (regency/city), kecamatan (district), desa/kelurahan
 * (village/urban village).
 */

/** Kind of second-level area, in the official Kemendagri wording. */
export type RegencyType = 'KABUPATEN' | 'KOTA';

/** English label for RegencyType. KABUPATEN is rural, KOTA is urban. */
export type RegencyTypeEn = 'REGENCY' | 'CITY';

/**
 * Kind of fourth-level area. A KELURAHAN is an urban ward run by the regency
 * or city and carries a code starting 1xxx; a DESA governs itself and carries
 * a code starting 2xxx.
 */
export type VillageType = 'DESA' | 'KELURAHAN';

/** English label for VillageType. */
export type VillageTypeEn = 'VILLAGE' | 'URBAN_VILLAGE';

/** Whether an island is inhabited, in the official Kepmendagri wording. */
export type IslandStatus = 'BERPENGHUNI' | 'TIDAK BERPENGHUNI';

/** English label for IslandStatus. */
export type IslandStatusEn = 'INHABITED' | 'UNINHABITED';

/** Returned by the province and regency detail endpoints. */
export interface RegionMeta {
  /** Name of the capital. Null when unrecorded. */
  capital: string | null;
  /** Latitude of the centre point, decimal degrees, WGS 84. */
  latitude: number | null;
  /** Longitude of the centre point, decimal degrees, WGS 84. */
  longitude: number | null;
  /** Elevation of the capital above sea level, in metres. */
  elevation_m: number | null;
  /** Offset from UTC in hours: 7 for WIB, 8 for WITA, 9 for WIT. */
  timezone_utc_offset: number | null;
  /** Area in square kilometres. */
  area_km2: number | null;
  /** Population according to Ditjen Dukcapil. */
  population: number | null;
}

export interface Province {
  /** Official code with the dots removed, used in endpoint paths. "32". */
  id: string;
  /** Official dotted code from Kepmendagri. "32". */
  code: string;
  /** Official name, in Indonesian. Not translated. */
  name: string;
}

export interface Regency {
  /** "3273". */
  id: string;
  /** "32.73". */
  code: string;
  province_id: string;
  province_code: string;
  /** Official name, in Indonesian. Not translated. */
  name: string;
  /** Official Indonesian term. */
  type: RegencyType;
  /** English label for `type`. An approximation, not a legal equivalent. */
  type_en: RegencyTypeEn;
}

export interface District {
  /** "327301". */
  id: string;
  /** "32.73.01". */
  code: string;
  regency_id: string;
  regency_code: string;
  /** Official name, in Indonesian. Not translated. */
  name: string;
}

export interface Village {
  /** "3273011001". */
  id: string;
  /** "32.73.01.1001". */
  code: string;
  district_id: string;
  district_code: string;
  /** Official name, in Indonesian. Not translated. */
  name: string;
  /** Official Indonesian term. */
  type: VillageType;
  /** English label for `type`. An approximation, not a legal equivalent. */
  type_en: VillageTypeEn;
  /** Five digits. Null when the upstream source does not record one. */
  postal_code: string | null;
}

export interface Island {
  /** "110140001". */
  id: string;
  /** "11.01.40001". */
  code: string;
  province_id: string;
  province_code: string;
  /** Null when the island is recorded at province level only. */
  regency_id: string | null;
  /** Null when the island is recorded at province level only. */
  regency_code: string | null;
  /** Official name, in Indonesian. Not translated. */
  name: string;
  latitude: number | null;
  longitude: number | null;
  /** Official Indonesian term. Null when unrecorded. */
  status: IslandStatus | null;
  /** English label for `status`. Null when unrecorded. */
  status_en: IslandStatusEn | null;
  area_km2: number | null;
  /** Official remarks, in Indonesian. Usually a coordinate or PPKT note. */
  notes: string | null;
}

/**
 * The names of an area's parents, as carried by every detail endpoint.
 *
 * Detail endpoints carry them so that one request is enough to compose a
 * full address. The list endpoints do not: there the parent is already
 * implied by the path you called, and repeating it would duplicate the same
 * name thousands of times.
 */
export interface DistrictParents {
  /** Official name of the parent regency or city, in Indonesian. */
  regency_name: string;
  regency_type: RegencyType;
  /** English label for `regency_type`. An approximation, not a legal equivalent. */
  regency_type_en: RegencyTypeEn;
  province_id: string;
  province_code: string;
  /** Official name of the parent province, in Indonesian. */
  province_name: string;
}

/** Response of api/province/{id}.json */
export type ProvinceDetail = Province & RegionMeta & { regencies_count: number };

/** Response of api/regency/{id}.json */
export type RegencyDetail = Regency &
  RegionMeta & {
    /** Official name of the parent province, in Indonesian. */
    province_name: string;
    districts_count: number;
  };

/** Response of api/district/{id}.json */
export type DistrictDetail = District & DistrictParents & { villages_count: number };

/** Response of api/village/{id}.json */
export type VillageDetail = Village &
  DistrictParents & {
    /** Official name of the parent district, in Indonesian. */
    district_name: string;
    regency_id: string;
    regency_code: string;
  };

/** Response of api/island/{id}.json */
export type IslandDetail = Island & {
  /** Official name of the parent province, in Indonesian. */
  province_name: string;
  /** Null when the island is recorded at province level only. */
  regency_name: string | null;
};

/** Why a 2022 code was matched to the code in force now. */
export type ChangeNoteCode =
  | 'matched_by_name_same_parent'
  | 'matched_by_unique_name_nationwide'
  | 'ambiguous_successors';

/** One row of api/changes.json */
export interface Change {
  /** Code as it stood in 2022. */
  old_code: string | null;
  old_name: string | null;
  /**
   * reformatted: only the spelling of the code changed.
   * renamed: same code, different name.
   * moved: the code itself changed.
   * removed: no successor found.
   * added: the area is new.
   */
  status: 'reformatted' | 'renamed' | 'moved' | 'removed' | 'added';
  /** Code in force now. */
  new_code: string | null;
  /** `new_code` with the dots removed. */
  new_id: string | null;
  new_name: string | null;
  /**
   * exact: derived from the codes themselves.
   * by_name: inferred from matching names, so verify before relying on it.
   */
  confidence: 'exact' | 'by_name';
  /** Reason for the match, in Indonesian. */
  note: string | null;
  /** Reason for the match, in English. */
  note_en: string | null;
  /** Stable machine-readable form of `note`. Prefer this over the prose. */
  note_code: ChangeNoteCode | null;
}

/** Response of api/search-index.json */
export interface SearchIndex {
  fields: ['id', 'name', 'level'];
  levels: Record<'1' | '2' | '3', 'province' | 'regency' | 'district'>;
  note: string;
  /** Each row is [id, name, level]. */
  rows: Array<[string, string, 1 | 2 | 3]>;
}

/**
 * Response of api/search-index/villages.json,
 * api/search-index/villages/{provinceId}.json, and
 * api/search-index/islands.json.
 *
 * Every row belongs to the same level, so the level is stated once for the
 * whole file. The parents are the leading digits of `id` — 6, 4, and 2 for a
 * village; 4 and 2 for an island — so they are not repeated either.
 */
export interface SearchIndexLevel {
  fields: ['id', 'name'];
  level: 'village' | 'island';
  /** Present only in the per-province files. */
  province_id?: string;
  note: string;
  /** Each row is [id, name]. */
  rows: Array<[string, string]>;
}

/** Response of api/meta.json */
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
    villages_with_postal_code: number;
    islands: number;
    islands_inhabited: number;
    islands_uninhabited: number;
  };
  sources: Array<{
    name: string;
    url: string;
    license: string;
    used_for: string;
  }>;
}
