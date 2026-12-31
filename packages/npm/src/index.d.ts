/**
 * Types for @alfana/wilayah-indonesia.
 *
 * The shape matches the static API at
 * https://alfana.github.io/data-wilayah-indonesia/ exactly.
 *
 * Area names and the values of `type` and `status` stay in Indonesian,
 * because they are official terms from Kepmendagri rather than ordinary
 * words. English labels are supplied alongside in `type_en` and `status_en`;
 * treat those as approximations, not legal equivalents.
 */

/** Second-level area. KABUPATEN is rural, KOTA is urban. */
export type RegencyType = 'KABUPATEN' | 'KOTA';
export type RegencyTypeEn = 'REGENCY' | 'CITY';

/** Fourth-level area. DESA governs itself, KELURAHAN is an urban ward. */
export type VillageType = 'DESA' | 'KELURAHAN';
export type VillageTypeEn = 'VILLAGE' | 'URBAN_VILLAGE';

export type IslandStatus = 'BERPENGHUNI' | 'TIDAK BERPENGHUNI';
export type IslandStatusEn = 'INHABITED' | 'UNINHABITED';

/** Why a 2022 code was matched to the code in force now. */
export type ChangeNoteCode =
  | 'matched_by_name_same_parent'
  | 'matched_by_unique_name_nationwide'
  | 'ambiguous_successors';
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
  /** English label for `type`. An approximation, not a legal equivalent. */
  type_en: RegencyTypeEn;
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
  /** English label for `type`. An approximation, not a legal equivalent. */
  type_en: VillageTypeEn;
  /** Five digits, or null when the upstream source does not record one. */
  postal_code: string | null;
}

export interface Island {
  id: string;
  code: string;
  province_id: string;
  province_code: string;
  /** Null when the island is recorded at province level only. */
  regency_id: string | null;
  regency_code: string | null;
  name: string;
  latitude: number | null;
  longitude: number | null;
  status: IslandStatus | null;
  /** English label for `status`. Null when unrecorded. */
  status_en: IslandStatusEn | null;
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
  /** `by_name` means it was inferred from matching names. Verify before use. */
  confidence: 'exact' | 'by_name';
  /** Reason for the match, in Indonesian. */
  note: string | null;
  /** Reason for the match, in English. */
  note_en: string | null;
  /** Stable machine-readable form of `note`. Prefer this over the prose. */
  note_code: ChangeNoteCode | null;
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

/** Finds one area by its dotless code. The level is inferred from the length. */
export function find(id: string): Province | Regency | District | Village | Island | null;

/** The names of an area's parents, as the detail endpoints carry them. */
export interface Parents {
  district_name?: string;
  regency_id?: string;
  regency_code?: string;
  regency_name?: string;
  regency_type?: RegencyType;
  regency_type_en?: RegencyTypeEn;
  province_id?: string;
  province_code?: string;
  province_name?: string;
}

/**
 * One area together with the names of all its parents, shaped exactly like the
 * api/{level}/{id}.json endpoints. Use it when all you hold is a village code
 * and what you need is the full address, without calling find() four times.
 *
 * For an island, only `province_name` and `regency_name` are added, and
 * `regency_name` is null when the island is recorded at province level only.
 */
export function detail(
  id: string
): (Province | Regency | District | Village | Island) & Parents | null;

/**
 * An area's parents, largest first, not including the area itself.
 * Empty for a province, and for a code that is not known.
 */
export function ancestors(id: string): Array<Province | Regency | District>;

export function postalCode(villageId: string): string | null;

export function search(
  query: string,
  options?: { levels?: Level[]; limit?: number }
): SearchResult[];

export function changes(): Change[];
export function changes(oldCode: string): Change | null;

export function meta(): Meta;
