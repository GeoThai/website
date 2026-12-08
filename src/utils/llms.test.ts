import { expect, test } from 'bun:test';

import { type LlmsContext, renderLlms, renderLlmsFull } from './llms';

const ctx: LlmsContext = {
  siteUrl: 'https://geothai.fasu.dev',
  dataVersion: 'v2026.10.23',
  cdnUrl: 'https://cdn.jsdelivr.net/gh/GeoThai/data@v2026.10.23',
  repoUrl: 'https://github.com/GeoThai/data',
  orgUrl: 'https://github.com/GeoThai',
  jsonZipUrl: 'https://github.com/GeoThai/data/releases/download/v2026.10.23/geothai-json.zip',
  csvZipUrl: 'https://github.com/GeoThai/data/releases/download/v2026.10.23/geothai-csv.zip',
  xlsxUrl: 'https://github.com/GeoThai/data/releases/download/v2026.10.23/geothai.xlsx',
  sqliteUrl: 'https://github.com/GeoThai/data/releases/download/v2026.10.23/geothai.sqlite',
  shapefileZipUrl:
    'https://github.com/GeoThai/boundaries/releases/latest/download/boundaries-shapefile.zip',
  releaseUrl: 'https://github.com/GeoThai/data/releases/tag/v2026.10.23',
  postalCodeCount: 976,
  datapackage: {
    title: 'GeoThai',
    description: 'Every province, district, subdistrict and postal code of Thailand.',
    version: '2026.10.23',
    created: '2026-10-22T04:31:33.623Z',
    licenses: [{ name: 'CC-BY-4.0', path: 'https://creativecommons.org/licenses/by/4.0/' }],
    sources: [
      { title: 'dopa-ccaatt', path: 'https://stat.bora.dopa.go.th/dload/ccaatt.xlsx' },
      { title: 'thailand-geography-json', path: 'https://github.com/thailand-geography-data' },
      { title: 'thailandpost-postcode-2558', path: 'https://file.thailandpost.com/2558.pdf' },
      { title: 'DOPA population file', path: 'https://stat.bora.dopa.go.th/population' },
      { title: 'Thailand Post office lists', path: 'https://data.go.th/dataset/thp-02' },
      { title: 'Thai Wikipedia postal code list', path: 'https://th.wikipedia.org/wiki/รหัสไปรษณีย์' },
      {
        title: 'kongvut/thai-province-data',
        path: 'https://github.com/kongvut/thai-province-data',
      },
    ],
    counts: { provinces: 77, districts: 928, subdistricts: 7436, abolished: 1583 },
    resources: [
      {
        name: 'provinces-json',
        path: 'json/provinces.json',
        format: 'json',
        schema: {
          fields: [
            { name: 'code', type: 'string', description: 'DOPA province code' },
            { name: 'name_th', type: 'string', description: 'Thai name' },
            { name: 'name_en', type: 'string', description: 'English name' },
          ],
        },
      },
      {
        name: 'districts-json',
        path: 'json/districts.json',
        format: 'json',
        schema: {
          fields: [
            { name: 'code', type: 'string', description: 'DOPA district code' },
            { name: 'province_code', type: 'string', description: 'DOPA province code' },
          ],
        },
      },
      {
        name: 'subdistricts-json',
        path: 'json/subdistricts.json',
        format: 'json',
        schema: {
          fields: [
            { name: 'code', type: 'string', description: 'DOPA subdistrict code' },
            { name: 'postal_codes', type: 'array', description: 'Postal codes of the subdistrict' },
          ],
        },
      },
      {
        name: 'abolished-json',
        path: 'json/abolished.json',
        format: 'json',
        schema: {
          fields: [
            { name: 'code', type: 'string', description: 'Retired DOPA code' },
            { name: 'successors', type: 'array', description: 'Codes that took its place' },
          ],
        },
      },
      { name: 'tree', path: 'json/tree.json', format: 'json' },
    ],
  },
};

test('renderLlms writes a short llms.txt with counts, packages, downloads and pages', () => {
  const text = renderLlms(ctx);
  expect(text.startsWith('# GeoThai\n')).toBe(true);
  expect(text).toContain('\n> ');
  expect(text).toContain('77');
  expect(text).toContain('928');
  expect(text).toContain('7,436');
  expect(text).toContain('1,583');
  expect(text).toContain('976');
  expect(text).toContain('v2026.10.23');
  expect(text).toContain('@geothai/core');
  expect(text).toContain('geothai@<4.2.2');
  expect(text).toContain('https://pypi.org/project/geothai/');
  expect(text).toContain('@geothai/maps-svelte');
  expect(text).toContain(ctx.jsonZipUrl);
  expect(text).toContain(ctx.csvZipUrl);
  expect(text).toContain('geothai.xlsx');
  expect(text).toContain('geothai.sqlite');
  expect(text).toContain('boundaries-shapefile.zip');
  expect(text).toContain(`${ctx.cdnUrl}/json/tree.json`);
  expect(text).toContain(`${ctx.cdnUrl}/csv/subdistricts.csv`);
  expect(text).toContain('CC BY 4.0');
  expect(text).toContain('CC BY 3.0 IGO');
  expect(text).toContain(`${ctx.orgUrl}/boundaries/releases/latest/download/provinces.geojson`);
  expect(text).toContain(`${ctx.orgUrl}/boundaries/releases/latest/download/boundaries.topojson`);
  expect(text).toContain(`${ctx.siteUrl}/downloads/`);
  expect(text).toContain(`${ctx.siteUrl}/docs/`);
  expect(text).toContain(`${ctx.siteUrl}/api/`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/meta.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/openapi.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/provinces.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/provinces/{code}.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/districts/{code}.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/postal-codes/{code}.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/abolished.json`);
  expect(text).toContain(`${ctx.siteUrl}/map/`);
  expect(text).toContain(`${ctx.siteUrl}/match/`);
  expect(text).toContain(`${ctx.siteUrl}/postal-codes/`);
  expect(text).toContain(`${ctx.siteUrl}/changelog/`);
  expect(text).toContain(`${ctx.siteUrl}/llms-full.txt`);
});

test('renderLlmsFull writes a self-contained reference with code, schemas and boundaries', () => {
  const text = renderLlmsFull(ctx);
  expect(text).toContain('# GeoThai');
  expect(text).toContain('v2026.10.23');
  expect(text).toContain('7,436');
  expect(text).toContain('datapackage.json');
  expect(text).toContain('geothai.xlsx');
  expect(text).toContain('geothai.sqlite');
  expect(text).toContain('dist_code');
  expect(text).toContain('prov_code');
  expect(text).toContain('boundaries-shapefile.zip');

  expect(text).toContain('@geothai/core');
  expect(text).toContain("address('840503')");
  expect(text).toContain("search('phangan')");
  expect(text).toContain('matchAbolished');
  expect(text).toContain("'104702', '104703'");
  expect(text).toContain('geothai@<4.2.2');
  expect(text).toContain('getXByCriterion');
  expect(text).toContain('@geothai/core/abolished');
  expect(text).toContain('from geothai import address, match, search');
  expect(text).toContain('match_abolished("แขวงบางนา"');
  expect(text).toContain("('104702', '104703')");
  expect(text).toContain('fromNames');
  expect(text).toContain('choropleth');
  expect(text).toContain('toSvg');

  expect(text).toContain('CC BY 4.0');
  expect(text).toContain('CC BY 3.0 IGO');
  expect(text).toContain('Royal Thai Survey Department');
  expect(text).toContain('UTF-8 with BOM');
  expect(text).toContain('space-separated');

  expect(text).toContain('### provinces-json');
  expect(text).toContain('DOPA province code');
  expect(text).toContain('### subdistricts-json');
  expect(text).toContain('postal_codes');
  expect(text).toContain('### abolished-json');
  expect(text).toContain('Codes that took its place');
  expect(text).toContain('tree.json');

  expect(text).toContain('code: null');
  expect(text).toContain('codes: [...]');
  expect(text).toContain('2 MB');
  expect(text).toContain(`${ctx.cdnUrl}/json/tree.json`);
  expect(text).toContain(`${ctx.orgUrl}/boundaries/releases/latest/download/subdistricts.geojson`);
  expect(text).toContain(`${ctx.siteUrl}/downloads/`);
  expect(text).toContain(`${ctx.siteUrl}/api/`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/meta.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/provinces.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/provinces/{code}.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/provinces/{code}/districts.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/districts/{code}.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/districts/{code}/subdistricts.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/postal-codes/{code}.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/abolished.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/openapi.json`);
  expect(text).toContain(`${ctx.siteUrl}/api/v1/postal-codes/10200.json`);
  expect(text).toContain('console.log(data.length);');
  expect(text).not.toContain('data.subdistricts');
  expect(text).toContain('api_version: "1"');
  expect(text).toContain(`${ctx.siteUrl}/match/`);
});

test('renderLlms indexes Address Kit concisely while renderLlmsFull includes runnable examples', () => {
  const shortText = renderLlms(ctx);
  expect(shortText).toContain(`${ctx.siteUrl}/address-kit/`);
  expect(shortText).toContain('npm install @geothai/address-kit @geothai/core');
  expect(shortText).toContain('<geothai-address>');
  expect(shortText).toContain('useAddressForm');
  expect(shortText).not.toContain('#### Headless controller');

  const fullText = renderLlmsFull(ctx);
  expect(fullText).toContain(`${ctx.siteUrl}/address-kit/`);
  expect(fullText).toContain('npm install @geothai/address-kit @geothai/core');
  expect(fullText).toContain('createAddressController');
  expect(fullText).toContain('<geothai-address');
  expect(fullText).toContain('useAddressForm');
});
