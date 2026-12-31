# Data Wilayah Indonesia

*[Bahasa Indonesia](README.md) · **English***

Data and a static API for Indonesia's administrative areas, as laid down in **Decree of the Minister of Home Affairs No. 300.2.2-2430 of 2025** (Kepmendagri).

No API key, no rate limit, no database. It is plain JSON files you can fetch from anywhere — a browser, a phone, a server, or a one-off script.

| | |
| --- | ---: |
| Provinces | 38 |
| Regencies (*kabupaten*) | 416 |
| Cities (*kota*) | 98 |
| Districts (*kecamatan*) | 7,285 |
| Villages (*desa*) | 75,266 |
| Urban villages (*kelurahan*) | 8,496 |
| Islands | 17,374 |

**Documentation and demo:** <https://alfana.github.io/data-wilayah-indonesia/>

---

## The four levels

Indonesia divides its territory into four levels. Area names in this dataset are never translated — they appear exactly as published — so it helps to know the Indonesian terms:

| Level | Indonesian | English used here |
| --- | --- | --- |
| 1 | provinsi | province |
| 2 | kabupaten / kota | regency / city |
| 3 | kecamatan | district |
| 4 | desa / kelurahan | village / urban village |

A *kabupaten* is the rural kind of second-level area and a *kota* the urban kind; both sit directly under a province and neither is subordinate to the other. At the fourth level, a *desa* governs itself under its own elected head, while a *kelurahan* is an urban ward administered by the regency or city.

## Quick start

```js
const base = 'https://alfana.github.io/data-wilayah-indonesia/';

const provinces = await fetch(base + 'api/provinces.json').then((r) => r.json());
const regencies = await fetch(base + 'api/regencies/32.json').then((r) => r.json());
const districts = await fetch(base + 'api/districts/3273.json').then((r) => r.json());
const villages  = await fetch(base + 'api/villages/327301.json').then((r) => r.json());
```

Full examples for other languages are in [`examples/`](examples): [JavaScript](examples/javascript.js) · [Python](examples/python.py) · [PHP](examples/php.php) · [Laravel](examples/laravel.md) · [Dart/Flutter](examples/dart.dart) · [Go](examples/go.go). TypeScript types are in [`types/index.d.ts`](types/index.d.ts).

## Language

Everything a machine reads is in English: field names, the OpenAPI spec, the JSON Schemas, and the TypeScript types.

Values that come from the decree stay in Indonesian, because they are legal terms and not ordinary words. Where a usable English label exists it is supplied alongside, in a field with an `_en` suffix:

| Indonesian value | English field | Value |
| --- | --- | --- |
| `type: "KABUPATEN"` | `type_en` | `"REGENCY"` |
| `type: "KOTA"` | `type_en` | `"CITY"` |
| `type: "DESA"` | `type_en` | `"VILLAGE"` |
| `type: "KELURAHAN"` | `type_en` | `"URBAN_VILLAGE"` |
| `status: "BERPENGHUNI"` | `status_en` | `"INHABITED"` |
| `status: "TIDAK BERPENGHUNI"` | `status_en` | `"UNINHABITED"` |

**These are conventional labels, not legal equivalents.** When you cite an official source, quote the Indonesian value. The `_en` field is there so an English-language interface has something to display, not so the Indonesian one can be discarded.

Area names and the `notes` field on islands are never translated. The name is the identifier.

## Endpoints

All paths are relative to `https://alfana.github.io/data-wilayah-indonesia/`.

### Lists

| Path | Contents |
| --- | --- |
| `api/provinces.json` | all 38 provinces |
| `api/regencies.json` | all 514 regencies and cities |
| `api/districts.json` | all 7,285 districts |
| `api/regencies/{provinceId}.json` | regencies and cities in one province |
| `api/districts/{regencyId}.json` | districts in one regency or city |
| `api/villages/{districtId}.json` | villages in one district |
| `api/islands.json` | all 17,374 islands |
| `api/islands/province/{provinceId}.json` | islands in one province |
| `api/islands/regency/{regencyId}.json` | islands in one regency or city |

### One area in detail

| Path | Contents |
| --- | --- |
| `api/province/{id}.json` | province, with capital, coordinates, area, population |
| `api/regency/{id}.json` | regency or city, with the same metadata |
| `api/district/{id}.json` | district |
| `api/village/{id}.json` | village, with its postal code and the name of every parent |
| `api/island/{id}.json` | island, with coordinates, area, and whether it is inhabited |

### Everything else

| Path | Contents |
| --- | --- |
| `api/search-index.json` | compact index of provinces, regencies, and districts for client-side search |
| `api/search-index/villages.json` | all 83,762 villages as `[id, name]` pairs, 2.2 MB |
| `api/search-index/villages/{provinceId}.json` | villages of one province only, about 60 KB each |
| `api/search-index/islands.json` | all 17,374 islands as `[id, name]` pairs |
| `api/meta.json` | data version, legal basis, row counts, list of sources |
| `openapi.yaml` | OpenAPI 3.1 spec covering every endpoint |
| `schema/*.schema.json` | JSON Schema for each shape |
| `api/boundaries/provinces.geojson` | boundaries of all 38 provinces |
| `api/boundaries/regencies/{provinceCode}.geojson` | regency and city boundaries within one province |
| `api/boundary/province/{id}.geojson` | boundary of one province |
| `api/boundary/regency/{id}.geojson` | boundary of one regency or city |
| `api/changes.json` | every code change from the 2022 codes to the current ones |
| `api/change/{oldId}.json` | what became of one old code: renamed, moved, or removed |

## Shape of the data

```jsonc
// api/provinces.json
[{ "id": "11", "code": "11", "name": "Aceh" }]

// api/regencies/32.json
[{
  "id": "3273", "code": "32.73",
  "province_id": "32", "province_code": "32",
  "name": "Kota Bandung", "type": "KOTA", "type_en": "CITY"
}]

// api/village/1101012001.json
{
  "id": "1101012001", "code": "11.01.01.2001",
  "district_id": "110101", "district_code": "11.01.01",
  "name": "Keude Bakongan", "type": "DESA", "type_en": "VILLAGE",
  "postal_code": "23773"
}

// api/province/32.json
{
  "id": "32", "code": "32", "name": "Jawa Barat",
  "capital": "Bandung",
  "latitude": -6.902224715926122, "longitude": 107.61875975420881,
  "elevation_m": 739, "timezone_utc_offset": 7,
  "area_km2": 37053.331, "population": 51316378,
  "regencies_count": 27
}
```

### Detail endpoints carry their parents

A **detail** endpoint includes the name of every parent up to the province, so
one request is enough to compose a full address:

```jsonc
// api/village/1101012001.json
{
  "id": "1101012001", "code": "11.01.01.2001",
  "name": "Keude Bakongan", "type": "DESA", "type_en": "VILLAGE",
  "postal_code": "23773",

  "district_id": "110101",  "district_code": "11.01.01",  "district_name": "Bakongan",
  "regency_id":  "1101",    "regency_code":  "11.01",     "regency_name":  "Kabupaten Aceh Selatan",
  "regency_type": "KABUPATEN", "regency_type_en": "REGENCY",
  "province_id": "11",      "province_code": "11",        "province_name": "Aceh"
}
```

A **list** endpoint does not, and should not: there the parent is already
implied by the path you called, and repeating it would duplicate the same name
thousands of times.

### Searching by name

`api/search-index.json` holds provinces, regencies, and districts — 7,837 rows,
200 KB. Small enough to load once in a browser.

Villages live in their own files, being eleven times as numerous:

```js
// One province only — about 60 KB.
const idx = await fetch(base + 'api/search-index/villages/32.json').then((r) => r.json());
const hits = idx.rows.filter(([, name]) => name.toLowerCase().includes('sukarasa'));

// The whole country at once — 2.2 MB.
const all = await fetch(base + 'api/search-index/villages.json').then((r) => r.json());
```

Each row is just `[id, name]`. The district, regency, and province are the
leading 6, 4, and 2 digits of that `id`, so they are not repeated.

### Two forms of the code

Every area carries both an `id` and a `code`, always.

- `id` — the code without dots, e.g. `3273011001`. This is what endpoint paths use.
- `code` — the official dotted code as written in the decree, e.g. `32.73.01.1001`.

The length of `id` tells you the level: 2 digits for a province, 4 for a regency or city, 6 for a district, 10 for a village. A parent's code is a prefix of its children's, so `3273011001` necessarily sits in district `327301`, regency `3273`, province `32`. That property lets you filter without calling another endpoint.

### Postal codes

Every village and urban village carries a five-digit `postal_code`. All 83,762 rows are filled in. The value is `null` should the upstream source ever lack one.

One postal code often serves many villages, and some large villages are served by more than one. What is recorded here is a single primary code per village, so do not treat it as the sole determiner of an address.

### Islands

Island codes read `PP.KK.NNNNN`: two digits of province, two of regency or city, then a five-digit serial. When the regency part is `00`, the island is recorded at province level and has not been assigned to any regency — in the JSON, `regency_id` and `regency_code` are `null`. There are 56 of these.

Whether an island is inhabited is given as `BERPENGHUNI` / `INHABITED` (1,588 islands), `TIDAK BERPENGHUNI` / `UNINHABITED` (12,985), or `null` where it is not recorded (2,801).

The `notes` field carries official remarks, in Indonesian, usually a coordinate adjustment or a marker that the island is a PPKT — an outermost small island.

## Downloading everything

| File | Contents |
| --- | --- |
| `download/provinces.csv` · `.json` | provinces |
| `download/regencies.csv` · `.json` | regencies and cities |
| `download/districts.csv` · `.json` | districts |
| `download/villages.csv` · `.json` | villages, with postal codes |
| `download/islands.csv` · `.json` | islands |
| `download/meta.csv` | capital, coordinates, elevation, time zone, area, population |
| `download/changes.csv` · `.json` | mapping from the 2022 codes to the current ones |
| `download/nested.json` | the whole hierarchy in one nested file |
| `download/wilayah.sql` | schema and data for MySQL, MariaDB, PostgreSQL, or SQLite |

## Generating a client

The OpenAPI 3.1 spec lives at `https://alfana.github.io/data-wilayah-indonesia/openapi.yaml`, covering 25 endpoints with a JSON Schema for every shape. Its summaries and descriptions are in English, so a generated client is readable without knowing Indonesian.

```bash
# with openapi-generator
openapi-generator-cli generate \
  -i https://alfana.github.io/data-wilayah-indonesia/openapi.yaml \
  -g python -o ./wilayah-client
```

The schemas are also usable on their own, to validate data entering your system — `ajv` in JavaScript, `jsonschema` in Python. `npm run check-schema` confirms that the output in `dist/` really does match the published schemas: all 118,606 rows are checked, not a sample.

## Boundaries

Province and regency boundaries are available as GeoJSON, ready for Leaflet, MapLibre, Mapbox GL, OpenLayers, or `d3-geo`.

```js
const res = await fetch('https://alfana.github.io/data-wilayah-indonesia/api/boundaries/provinces.geojson');
L.geoJSON(await res.json()).addTo(map);
```

Each `Feature` carries `code`, `id`, `name`, and the `latitude` and `longitude` of its centre, so a map can be labelled without a second request.

The geometry is simplified with Douglas–Peucker at a tolerance of 0.0005 degrees — roughly 55 metres at the equator — and coordinates are rounded to five decimal places. That gives 1.22 MB for every province and 2.25 MB for every regency: smooth enough for a web map, but **do not use it to measure area, settle a boundary dispute, or for anything legal.** For that, take the full geometry from [cahyadsn/wilayah_boundaries](https://github.com/cahyadsn/wilayah_boundaries) or from Badan Informasi Geospasial.

District and village boundaries are not included. Upstream they run to more than 100 MB, too large to serve from GitHub Pages.

Mind the coordinate order. GeoJSON uses `[longitude, latitude]` while the upstream data uses `[latitude, longitude]`; the swap is already done here, but Leaflet's `L.marker` still wants `[latitude, longitude]`.

## Migrating from the 2022 codes

A database still using the 2022 Kepmendagri codes can be mapped to the current ones through `api/changes.json` or `download/changes.csv`. Rows that did not change at all are not listed.

| Status | Count | Meaning |
| --- | ---: | --- |
| not listed | 82,226 | code and name identical, nothing to do |
| `reformatted` | 587 | only the spelling changed, e.g. `KAB. ACEH SELATAN` became `Kabupaten Aceh Selatan` |
| `renamed` | 2,104 | same code, genuinely different name |
| `moved` | 6,104 | the code changed, the area did not |
| `removed` | 260 | no successor exists in the current data |
| `added` | 578 | new area, absent in 2022 |

The `confidence` column says how far a row can be trusted:

- `exact` — the conclusion comes from the codes themselves, not from a guess.
- `by_name` — old and new were paired because the names match, not because any document says so. **Check it yourself before using it to migrate production data.**

Each row also carries `note` (Indonesian), `note_en` (English), and `note_code`. Match on `note_code`, never on the prose: the wording may be reworded, the code will not.

| `note_code` | Meaning |
| --- | --- |
| `matched_by_name_same_parent` | matched by name under the same parent, not by code |
| `matched_by_unique_name_nationwide` | parent changed; matched by a name that is unique nationwide at this level |
| `ambiguous_successors` | more than one candidate successor shares the name, left undecided |

Most `moved` rows come from the splitting of Papua, when 26 regencies and cities passed from Papua and Papua Barat to Papua Selatan, Papua Tengah, Papua Pegunungan, and Papua Barat Daya. The districts and villages beneath them moved too, and are mapped by following their parents.

Matching by name is accepted only when the name is unique at that level. Crossing a provincial border is allowed only into a province created by that split, so a village name that happens to be unique is not paired with somewhere at the other end of the country.

For example: three villages in Kabupaten Karo affected by the Sinabung eruption — Sukameriah, Simacem, and Bekerah — moved to a different district, so their codes changed even though the villages still exist.

## Installed, not called

If your application has to work offline, the data can ship with it.

```bash
npm install @alfana/wilayah-indonesia
```

```js
const wilayah = require('@alfana/wilayah-indonesia');
wilayah.regencies('32');            // no network call
wilayah.postalCode('3273011001');   // "40152"
```

```bash
composer require alfana/wilayah-indonesia
```

```php
use Alfana\Wilayah\Facades\Wilayah;
Wilayah::regencies('32');
```

For Laravel there are migrations for five tables and a `php artisan wilayah:seed` command, if you want SQL relations and queries. Details in [`packages/npm`](packages/npm/README.md) and [`packages/php`](packages/php/README.md).

Neither package has been published to npm or Packagist yet.

## Ready-made components

Cascading dropdowns for React, Vue 3, and Flutter are in [`components/`](components/README.md), ready to copy into your project. All three already handle clearing the levels below when a higher one changes, discarding responses that arrived too late, caching, and exposing the selected village's postal code.

Their interface text can be switched to English with `lang="en"` on React and Vue, or `WilayahLabels.en` on Flutter. Area names are never translated.

## Running it yourself

Node.js 18 or newer. No third-party dependencies at all.

```bash
git clone https://github.com/Alfana/data-wilayah-indonesia.git
cd data-wilayah-indonesia

npm run fetch     # download the upstream SQL dumps into .cache/
npm run import    # turn them into curated CSV in data/
npm run changes   # compare with the 2022 codes, write data/changes.csv
npm run boundaries # download boundaries and convert them to GeoJSON
npm run check-schema # confirm dist/ matches schema/
npm run validate  # check the data holds together
npm run build     # generate dist/
npm run serve     # try it at http://localhost:8080
```

`npm run all` does the download, import, code mapping, validation, and build in one go.

Console output from these scripts is in Indonesian.

`data/` holds the curated CSV and is committed. `.cache/` and `dist/` are regenerated, so both are git-ignored.

### Publishing your own copy

1. Fork this repository.
2. Under **Settings → Pages**, set Source to **GitHub Actions**.
3. Run the **Validasi dan terbitkan** workflow from the Actions tab, or push a commit to `main`.

It will appear at `https://<your-name>.github.io/data-wilayah-indonesia/`. Remember to change the `base` address in the example files.

The contents of `dist/` can equally be uploaded as-is to Netlify, Cloudflare Pages, Vercel, S3, or nginx. There is no server-side code to run.

## How the data is kept honest

The upstream data is not swallowed whole. On every import:

- Area names are cleaned of stray whitespace. Spelling and capitalisation are **not** touched, because those belong to the ministry.
- Every change made to the upstream data is recorded in [`data/corrections.json`](data/corrections.json), with the value before and after, so anyone can review it.
- `npm run validate` checks for duplicate codes, that `id` and `code` agree, that each parent exists, that codes nest correctly, that `type` matches the name and the serial, and that coordinates fall within Indonesia. It also runs in CI and fails the build when something is wrong.

A weekly workflow re-downloads the upstream data and opens a pull request when something changed, so a ministerial update does not have to be waited for by hand — and a human still reviews it before it is merged.

### Found something wrong?

Open an issue with the **Wrong data** form: the area code, the name as it currently reads, the name it should be, and an official reference. See [CONTRIBUTING.md](CONTRIBUTING.md). Issues and pull requests in English are welcome.

For a security problem, do not open a public issue — see [SECURITY.md](SECURITY.md). Taking part here means upholding the [code of conduct](CODE_OF_CONDUCT.md).

## Known limitations

- Capital, coordinates, elevation, time zone, area, and population are available only for provinces and regencies. Districts and villages have none.
- Population follows the Ditjen Dukcapil release for the second half of 2024, so it is not a daily figure.
- Full boundary polygons are not included; they run to tens of megabytes. Take them from upstream if you need them.
- Postal codes are not part of the decree, so they come from a separate source.

## Versioning and releases

Two things here change for different reasons, and they do not share one number.

**The shape of the API** — field names, endpoint names, and what they mean —
follows [Semantic Versioning](https://semver.org/). The number is in
`api/meta.json`. A field is only removed or given a new meaning in a MAJOR
release, so your application can pin the MAJOR and let MINOR rise.

**The contents** carry a date and a legal basis instead, both in `api/meta.json`
as `generated_at` and `legal_basis`. A village renamed by a new ministerial
decree is **not** a breaking change: the shape is identical, the data simply
follows the state. Every such change is traceable through `api/changes.json`.

Every release is tagged and recorded in [CHANGELOG.md](CHANGELOG.md). The
download files, and one archive holding the whole static API, are attached to
the [releases page](https://github.com/Alfana/data-wilayah-indonesia/releases),
so they can be pinned to and will never shift under you — unlike the GitHub
Pages address, which always serves the latest.

## Credits and licence

The code in this repository is [MIT](LICENSE) licensed.

The area codes come from the Ministry of Home Affairs of the Republic of Indonesia, by way of [cahyadsn/wilayah](https://github.com/cahyadsn/wilayah), also MIT. Land areas come from Badan Informasi Geospasial and population figures from Ditjen Dukcapil. Full copyright notices are in [NOTICE](NOTICE).

The endpoint layout follows the pattern introduced by [emsifa/api-wilayah-indonesia](https://github.com/emsifa/api-wilayah-indonesia), so an application already using that pattern can switch without rewriting its calls.
