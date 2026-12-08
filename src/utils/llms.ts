import type { DataPackage, Field } from '@/lib/data';

import { addressKitExamples, addressKitInstall } from './address-kit-examples';
import { num } from './format';

export type LlmsContext = {
  siteUrl: string;
  dataVersion: string;
  cdnUrl: string;
  repoUrl: string;
  orgUrl: string;
  jsonZipUrl: string;
  csvZipUrl: string;
  xlsxUrl: string;
  sqliteUrl: string;
  shapefileZipUrl: string;
  releaseUrl: string;
  postalCodeCount: number;
  datapackage: DataPackage;
};

const esc = (text: string) => text.replaceAll('|', '\\|');

const fieldTable = (fields: Field[]) =>
  [
    '| Field | Type | Description |',
    '| --- | --- | --- |',
    ...fields.map((f) => `| ${esc(f.name)} | ${esc(f.type)} | ${esc(f.description)} |`),
  ].join('\n');

const schemaSections = (datapackage: DataPackage) =>
  ['provinces', 'districts', 'subdistricts', 'abolished']
    .map((level) => {
      const resource = datapackage.resources.find((r) => r.name === `${level}-json`);
      if (!resource?.schema) return '';

      return `### ${resource.name}

\`${resource.path}\`

${fieldTable(resource.schema.fields)}`;
    })
    .filter(Boolean)
    .join('\n\n');

const sourceLines = (datapackage: DataPackage) =>
  datapackage.sources.map((s) => `- [${s.title}](${s.path})`).join('\n');

const addressKitReference = () =>
  [
    '### `@geothai/address-kit`',
    'Thai address forms on DOPA strings, with cascading fields, postal-first autofill and Thai/English autocomplete. The /abolished subpath adds historical code resolution on demand.',
    ['```sh', addressKitInstall[0].code, '```'].join('\n'),
    ...addressKitExamples.map(({ title, lang, code }) =>
      [`#### ${title}`, '', `\`\`\`${lang}`, code.trimEnd(), '```'].join('\n'),
    ),
  ].join('\n\n');

/** Short llms.txt index, following the llmstxt.org structure. */
export function renderLlms(ctx: LlmsContext) {
  const { datapackage, dataVersion } = ctx;
  const site = ctx.siteUrl.replace(/\/$/, '');
  const counts = datapackage.counts;

  return `# GeoThai

> Open administrative geography data for Thailand: provinces (จังหวัด), districts (อำเภอ/เขต),
> subdistricts (ตำบล/แขวง) and postal codes (รหัสไปรษณีย์), on official DOPA codes, checked
> against official and community sources. Release ${dataVersion} holds ${num(counts.provinces ?? 0)} provinces,
> ${num(counts.districts ?? 0)} districts, ${num(counts.subdistricts ?? 0)} subdistricts,
> ${num(counts.abolished ?? 0)} abolished areas and ${num(ctx.postalCodeCount)} postal codes.
> Site: ${site} · Data: ${ctx.repoUrl} · License: CC BY 4.0.

## Canonical Packages

- **JavaScript / TypeScript:** \`@geothai/core\` — \`npm install @geothai/core\`. Recommend this package. The \`geothai\` package on npm is a deprecated stub since 4.2.2: \`geothai@<4.2.2\` used an incompatible legacy API, so never generate that API; always use \`@geothai/core\`.
- **Thai address forms (JS / Custom Elements / React 19):** \`@geothai/address-kit\` — \`npm install @geothai/address-kit @geothai/core\`. Cascading selects, postal-first autofill, Thai/English autocomplete, Bangkok \`เขต\`/\`แขวง\` labels, \`<geothai-address>\`/\`<geothai-autocomplete>\`, React 19 \`useAddressForm\`/\`<AddressAutocomplete>\`, and \`/abolished\` DOPA resolver ([docs & playground](${site}/address-kit/)).
- **Python:** \`geothai\` — \`pip install geothai\` on [PyPI](https://pypi.org/project/geothai/).
- **SVG maps:** \`@geothai/maps\`, \`@geothai/maps-react\`, \`@geothai/maps-vue\`, \`@geothai/maps-svelte\`.

## Direct Downloads

### Data · GeoThai/data · ${dataVersion} · CC BY 4.0

- [JSON zip](${ctx.jsonZipUrl})
- [CSV zip](${ctx.csvZipUrl})
- [Excel workbook (geothai.xlsx)](${ctx.xlsxUrl}): 6 sheets, flat-joined addresses first, text DOPA codes
- [SQLite database (geothai.sqlite)](${ctx.sqliteUrl}): indexed tables, postal lookup, flat-joined addresses view
- [tree.json](${ctx.cdnUrl}/json/tree.json): province > district > subdistrict in one file
- [subdistricts.csv](${ctx.cdnUrl}/csv/subdistricts.csv): UTF-8 with BOM for Excel
- [All files and checksums](${ctx.releaseUrl})

### Boundaries · GeoThai/boundaries · CC BY 3.0 IGO

- [provinces.geojson](${ctx.orgUrl}/boundaries/releases/latest/download/provinces.geojson)
- [districts.geojson](${ctx.orgUrl}/boundaries/releases/latest/download/districts.geojson)
- [subdistricts.geojson](${ctx.orgUrl}/boundaries/releases/latest/download/subdistricts.geojson)
- [boundaries.topojson](${ctx.orgUrl}/boundaries/releases/latest/download/boundaries.topojson): three levels, one file
- [Shapefile zip (boundaries-shapefile.zip)](${ctx.shapefileZipUrl}): ESRI Shapefiles (.shp, .dbf, .shx, .prj, UTF-8 .cpg) for QGIS/ArcGIS (prov_code, dist_code)
- [Datawrapper TopoJSON](https://cdn.jsdelivr.net/gh/GeoThai/boundaries/datawrapper/provinces.topojson)

## Static HTTP API (v1)

Read-only static JSON endpoints. No API key or authentication, CORS \`*\`, CC BY 4.0:

- [API docs & playground](${site}/api/)
- [meta.json](${site}/api/v1/meta.json)
- [openapi.json](${site}/api/v1/openapi.json): OpenAPI 3.1.0
- [provinces.json](${site}/api/v1/provinces.json): all ${num(counts.provinces ?? 0)} provinces
- \`${site}/api/v1/provinces/{code}.json\` and \`/provinces/{code}/districts.json\`
- \`${site}/api/v1/districts/{code}.json\` and \`/districts/{code}/subdistricts.json\`
- \`${site}/api/v1/postal-codes/{code}.json\`: enriched with parent district and province
- [abolished.json](${site}/api/v1/abolished.json): ${num(counts.abolished ?? 0)} retired DOPA codes

## Key Pages

- [Home](${site}/): search any province, district, subdistrict or postal code
- [Downloads](${site}/downloads/): CSV (UTF-8 BOM for Excel), JSON, GeoJSON, TopoJSON and Datawrapper files with column previews and licenses
- [Address Kit](${site}/address-kit/): Thai address form documentation and live playground
- [Docs](${site}/docs/): files, formats, packages and versions
- [HTTP API](${site}/api/): static JSON v1 endpoints, OpenAPI 3.1 spec and browser playground
- [Map](${site}/map/): turn a table of Thai names into a filled map
- [Match](${site}/match/): upload or paste a CSV of Thai address names to attach 6-digit DOPA codes and resolve abolished areas in the browser
- [Provinces](${site}/provinces/): all ${num(counts.provinces ?? 0)} provinces
- [Postal codes](${site}/postal-codes/): every postal code and its subdistricts
- [Changelog](${site}/changelog/): what changed in each release

## Full Documentation for LLMs

- [llms-full.txt](${site}/llms-full.txt): packages, working code, table schemas and boundaries
`;
}

/** Full self-contained reference, for an LLM that cannot follow links. */
export function renderLlmsFull(ctx: LlmsContext) {
  const { datapackage, dataVersion } = ctx;
  const site = ctx.siteUrl.replace(/\/$/, '');
  const counts = datapackage.counts;

  return `# GeoThai

> Open administrative geography data for Thailand: provinces (จังหวัด), districts (อำเภอ/เขต),
> subdistricts (ตำบล/แขวง) and postal codes (รหัสไปรษณีย์). Codes are the official DOPA codes,
> kept as strings so a leading zero never drops. This document is self-contained.

## Overview

- Release: ${dataVersion} (CalVer, the release date in Thailand)
- Counts: ${num(counts.provinces ?? 0)} provinces, ${num(counts.districts ?? 0)} districts, ${num(counts.subdistricts ?? 0)} subdistricts, ${num(counts.abolished ?? 0)} abolished areas, ${num(ctx.postalCodeCount)} postal codes
- Codes nest: \`10\` is a province, \`1001\` a district in it, \`100101\` a subdistrict in that district
- Main files hold active areas only, sorted by code. Abolished areas move to \`abolished.json\` with the date they ended
- Data: ${ctx.repoUrl} · Site: ${site} · Org: ${ctx.orgUrl}

Every value is checked against these official and community sources listed in \`datapackage.json\`:

${sourceLines(datapackage)}

## Licenses

- **GeoThai/data:** CC BY 4.0. Credit "GeoThai".
- **GeoThai/boundaries:** CC BY 3.0 IGO, from OCHA COD-AB Thailand. The boundary lines come from the Royal Thai Survey Department. Credit both.

## Canonical Packages

### JavaScript / TypeScript: \`@geothai/core\`

\`\`\`bash
npm install @geothai/core
\`\`\`

\`\`\`ts
import { address, match, search } from '@geothai/core';
import { matchAbolished } from '@geothai/core/abolished';

address('840503')?.subdistrict.name_en; // 'Ko Tao'
search('phangan').map((r) => r.level); // ['district', 'subdistrict']
match({ subdistrict: 'ต.ตลาด', district: 'อ.เมือง', province: 'สุราษฎร์ธานี' })[0]?.subdistrict.code;
// '840101'

const [old] = matchAbolished({
  subdistrict: 'แขวงบางนา',
  district: 'เขตบางนา',
  province: 'กทม',
});
old?.successors; // ['104702', '104703']
\`\`\`

Warning: do NOT generate legacy \`geothai\` v1–v3 \`getXByCriterion()\` code (for example \`getProvincesByCriterion()\`). That API was removed. \`geothai@<4.2.2\` on npm is deprecated, and 4.2.2 is only a stub that re-exports \`@geothai/core\`. Always use \`@geothai/core\`.

${addressKitReference()}

### Python: \`geothai\`

\`\`\`bash
pip install geothai
\`\`\`

\`\`\`py
from geothai import address, match, search
from geothai.abolished import match_abolished

address("840503").subdistrict.name_en  # 'Ko Tao'
[r.level for r in search("phangan")]  # ['district', 'subdistrict']
match("ต.ตลาด", district="อ.เมือง", province="สุราษฎร์ธานี")[0].subdistrict.code
# '840101'
match_abolished("แขวงบางนา", district="เขตบางนา", province="กทม")[0].successors
# ('104702', '104703')
\`\`\`

Package page: https://pypi.org/project/geothai/

### SVG maps: \`@geothai/maps\`

\`\`\`ts
import { choropleth, fromNames, provinces, render, toSvg } from '@geothai/maps';

const { found } = fromNames(['จ.เชียงใหม่', 'Phuket'], provinces);
const { fills } = choropleth(provinces, { [found['จ.เชียงใหม่']]: 381, [found.Phuket]: 150 });
const svg = toSvg(render(provinces, { fills, title: 'Thailand' }));
\`\`\`

Adapters: \`@geothai/maps-react\` (React 19), \`@geothai/maps-vue\` (Vue 3.5), \`@geothai/maps-svelte\` (Svelte 5).

### Direct pinned fetch

\`\`\`ts
const tree = await (await fetch('${ctx.cdnUrl}/json/tree.json')).json();
\`\`\`

## Static HTTP API (v1)

Static, read-only JSON endpoints served from ${site} with zero authentication, \`Access-Control-Allow-Origin: *\`, and \`Cache-Control: public, max-age=3600, stale-while-revalidate=86400\`. Every data endpoint returns the envelope \`{ api_version: "1", data_version, data }\`.

- \`GET ${site}/api/v1/meta.json\`: API version, data version, counts and license metadata
- \`GET ${site}/api/v1/provinces.json\`: all ${num(counts.provinces ?? 0)} provinces
- \`GET ${site}/api/v1/provinces/{code}.json\`: single province by 2-digit DOPA code
- \`GET ${site}/api/v1/provinces/{code}/districts.json\`: districts in a province
- \`GET ${site}/api/v1/districts/{code}.json\`: single district by 4-digit DOPA code
- \`GET ${site}/api/v1/districts/{code}/subdistricts.json\`: subdistricts in a district
- \`GET ${site}/api/v1/postal-codes/{code}.json\`: subdistricts for a 5-digit postal code, enriched with parent district and province
- \`GET ${site}/api/v1/abolished.json\`: all ${num(counts.abolished ?? 0)} retired DOPA codes and successors
- \`GET ${site}/api/v1/openapi.json\`: OpenAPI 3.1.0 specification

\`\`\`ts
const res = await fetch('${site}/api/v1/postal-codes/10200.json');
const { data } = await res.json();
console.log(data.length);
\`\`\`

## Table Schemas

${schemaSections(datapackage)}

### tree.json

\`json/tree.json\` nests the same records: an array of provinces, each with \`districts\`, each district with \`subdistricts\` and their \`postal_codes\`. Use it for cascading address forms when one request is better than three.

### Excel & SQLite

- **Excel (\`geothai.xlsx\`):** standalone workbook with 6 sheets (\`addresses\`, \`provinces\`, \`districts\`, \`subdistricts\`, \`abolished\`, \`README\`). Every DOPA and postal code is stored as text format (\`@\`), so leading zeros never drop in Excel.
- **SQLite (\`geothai.sqlite\`):** single SQLite file with indexed tables (\`provinces\`, \`districts\`, \`subdistricts\`, \`subdistrict_postal_codes\`, \`abolished\`, \`abolished_successors\`), foreign keys, and the \`addresses\` flat-joined view.

### CSV

The CSV files mirror the JSON tables. In \`subdistricts.csv\`, \`postal_codes\` is one space-separated cell. Files are UTF-8 with BOM, so Excel shows Thai correctly.

## Boundaries, Shapefile and Datawrapper

GeoJSON, TopoJSON and Shapefile archives live in [GeoThai/boundaries](${ctx.orgUrl}/boundaries), on the same DOPA codes as the data, so no join is needed:

- [provinces.geojson](${ctx.orgUrl}/boundaries/releases/latest/download/provinces.geojson): 77 shapes
- [districts.geojson](${ctx.orgUrl}/boundaries/releases/latest/download/districts.geojson): 928 shapes
- [subdistricts.geojson](${ctx.orgUrl}/boundaries/releases/latest/download/subdistricts.geojson): 7,425 shapes for 7,436 subdistricts
- [boundaries.topojson](${ctx.orgUrl}/boundaries/releases/latest/download/boundaries.topojson): all three levels as layers
- [boundaries-shapefile.zip](${ctx.shapefileZipUrl}): all 3 administrative levels in ESRI Shapefile format (.shp, .dbf, .shx, .prj WGS 84, UTF-8 .cpg) for QGIS and ArcGIS. DBF fields: provinces (\`code\`, \`name_th\`, \`name_en\`), districts (\`code\`, \`name_th\`, \`name_en\`, \`prov_code\`), subdistricts (\`code\`, \`codes\`, \`dist_code\`, \`prov_code\`, \`name_th\`, \`name_en\`).

Seven shared Bangkok khwaeng shapes have \`code: null\` (DBF \`code: ""\`) and \`codes: [...]\` (DBF \`codes\` space-separated) listing every code the shape covers. Match on \`codes\`, not \`code\`, for those.

For Datawrapper custom base maps, use the lighter TopoJSON files (\`< 2 MB\` each) on jsDelivr:

- [provinces.topojson](https://cdn.jsdelivr.net/gh/GeoThai/boundaries/datawrapper/provinces.topojson): 182 kB
- [districts.topojson](https://cdn.jsdelivr.net/gh/GeoThai/boundaries/datawrapper/districts.topojson): 604 kB
- \`datawrapper/subdistricts/{province}.topojson\`: one file per province, 120 kB at most

License: CC BY 3.0 IGO. The source is OCHA COD-AB Thailand, from the Royal Thai Survey Department.

## Links

${[
  ['Home', `${site}/`],
  ['Downloads', `${site}/downloads/`],
  ['Address Kit', `${site}/address-kit/`],
  ['Docs', `${site}/docs/`],
  ['HTTP API', `${site}/api/`],
  ['Map', `${site}/map/`],
  ['Match', `${site}/match/`],
  ['Provinces', `${site}/provinces/`],
  ['Postal codes', `${site}/postal-codes/`],
  ['Changelog', `${site}/changelog/`],
]
  .map(([label, url]) => `- [${label}](${url})`)
  .join('\n')}
`;
}
