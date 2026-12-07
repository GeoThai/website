import { expect, test } from 'bun:test';

import type { DataPackage, District, Province, Subdistrict } from '@/lib/data';
import {
  type AbolishedArea,
  type BoundariesManifest,
  buildDownloadsCatalog,
  buildPreviewTables,
  type DownloadFile,
} from './downloads';

const field = (name: string, type: string, description: string) => ({ name, type, description });

const datapackage: DataPackage = {
  title: 'GeoThai',
  description: 'Thailand administrative divisions',
  version: '2026-01-01',
  created: '2026-01-01',
  licenses: [],
  sources: [],
  counts: { provinces: 77, districts: 928, subdistricts: 7436, abolished: 12 },
  resources: [
    {
      name: 'provinces-csv',
      path: 'csv/provinces.csv',
      format: 'csv',
      schema: {
        fields: [
          field('code', 'string', 'DOPA code'),
          field('name_th', 'string', 'Thai name'),
          field('name_en', 'string', 'English name'),
        ],
      },
    },
    {
      name: 'districts-csv',
      path: 'csv/districts.csv',
      format: 'csv',
      schema: {
        fields: [
          field('code', 'string', 'DOPA code'),
          field('name_th', 'string', 'Thai name'),
          field('name_en', 'string', 'English name'),
          field('province_code', 'string', 'Province code'),
        ],
      },
    },
    {
      name: 'subdistricts-csv',
      path: 'csv/subdistricts.csv',
      format: 'csv',
      schema: {
        fields: [
          field('code', 'string', 'DOPA code'),
          field('name_th', 'string', 'Thai name'),
          field('name_en', 'string', 'English name'),
          field('province_code', 'string', 'Province code'),
          field('district_code', 'string', 'District code'),
          field('postal_codes', 'array', 'Postal codes'),
        ],
      },
    },
    {
      name: 'abolished-csv',
      path: 'csv/abolished.csv',
      format: 'csv',
      schema: {
        fields: [
          field('code', 'string', 'DOPA code'),
          field('name_th', 'string', 'Thai name'),
          field('name_en', 'string', 'English name'),
          field('level', 'string', 'Administrative level'),
          field('parent_code', 'string', 'Parent code'),
          field('abolished_on', 'string', 'Abolition date'),
          field('successors', 'array', 'Successor codes'),
        ],
      },
    },
  ],
};

const manifest: BoundariesManifest = {
  version: '1.2.3',
  generated_at: '2026-01-01',
  counts: { provinces: 77, districts: 928, subdistrict_shapes: 7462, subdistricts: 7436 },
  simplify: '0.001',
  precision: 1000,
  shared_shapes: [],
  sources: [],
};

const dataVersion = '2026-01-01';
const repoUrl = 'https://github.com/GeoThai/data';
const boundariesUrl = 'https://github.com/GeoThai/boundaries';
const cdnUrl = `https://cdn.jsdelivr.net/gh/GeoThai/data@${dataVersion}`;
const release = `${repoUrl}/releases/download/${dataVersion}`;

const sizes: Record<string, number | undefined> = {
  [`${release}/geothai-csv.zip`]: 186447,
  [`${release}/geothai.xlsx`]: 543210,
  [`${release}/geothai.sqlite`]: 1234567,
  [`${cdnUrl}/csv/provinces.csv`]: 2912,
  [`${cdnUrl}/json/tree.json`]: 2296680,
  [`${boundariesUrl}/releases/download/v1.2.3/boundaries-shapefile.zip`]: 9876543,
};

const catalog = buildDownloadsCatalog({
  dataVersion,
  cdnUrl,
  repoUrl,
  boundariesUrl,
  datapackage,
  manifest,
  sizes,
});

const file = (files: DownloadFile[], name: string) => {
  const found = files.find((f) => f.name === name);
  if (!found) throw new Error(`missing ${name}`);
  return found;
};

test('bundles link pinned releases and formats', () => {
  expect(catalog.bundles.map((f) => f.name)).toEqual([
    'geothai-csv.zip',
    'geothai-json.zip',
    'geothai.xlsx',
    'geothai.sqlite',
  ]);

  expect(file(catalog.bundles, 'geothai-csv.zip')).toEqual({
    name: 'geothai-csv.zip',
    what: 'All 4 CSV tables (UTF-8 with BOM for Excel) + datapackage.json',
    href: `${release}/geothai-csv.zip`,
    format: 'ZIP · CSV',
    size: '182 kB',
  });
  expect(file(catalog.bundles, 'geothai-json.zip').href).toBe(`${release}/geothai-json.zip`);
  expect(file(catalog.bundles, 'geothai-json.zip').size).toBeUndefined();

  expect(file(catalog.bundles, 'geothai.xlsx')).toEqual({
    name: 'geothai.xlsx',
    what: 'Excel workbook with 6 sheets (flat-joined addresses first, plus provinces, districts, subdistricts, abolished and README) and text-formatted DOPA codes',
    href: `${release}/geothai.xlsx`,
    format: 'XLSX',
    size: '530 kB',
  });

  expect(file(catalog.bundles, 'geothai.sqlite')).toEqual({
    name: 'geothai.sqlite',
    what: 'Single SQLite database with indexed tables, postal code lookup and flat-joined addresses view',
    href: `${release}/geothai.sqlite`,
    format: 'SQLite',
    size: '1.2 MB',
  });
});

test('csv files are pinned to the CDN with row counts and optional sizes', () => {
  expect(catalog.csvFiles.map((f) => f.name)).toEqual([
    'provinces.csv',
    'districts.csv',
    'subdistricts.csv',
    'abolished.csv',
  ]);

  expect(file(catalog.csvFiles, 'provinces.csv').href).toBe(`${cdnUrl}/csv/provinces.csv`);
  expect(file(catalog.csvFiles, 'provinces.csv').count).toBe('77 rows');
  expect(file(catalog.csvFiles, 'provinces.csv').size).toBe('2.8 kB');
  expect(file(catalog.csvFiles, 'districts.csv').count).toBe('928 rows');
  expect(file(catalog.csvFiles, 'districts.csv').size).toBeUndefined();
  expect(file(catalog.csvFiles, 'subdistricts.csv').count).toBe('7,436 rows');
  expect(file(catalog.csvFiles, 'abolished.csv').count).toBe('12 rows');
  expect(file(catalog.csvFiles, 'abolished.csv').format).toBe('CSV');
});

test('json files are pinned to the CDN, with tree.json counted and sized', () => {
  expect(catalog.jsonFiles.map((f) => f.name)).toEqual([
    'tree.json',
    'provinces.json',
    'districts.json',
    'subdistricts.json',
    'abolished.json',
    'datapackage.json',
  ]);

  expect(file(catalog.jsonFiles, 'tree.json').href).toBe(`${cdnUrl}/json/tree.json`);
  expect(file(catalog.jsonFiles, 'tree.json').count).toBe('7,436 subdistricts');
  expect(file(catalog.jsonFiles, 'tree.json').size).toBe('2.2 MB');
  expect(file(catalog.jsonFiles, 'provinces.json').size).toBeUndefined();
  expect(file(catalog.jsonFiles, 'datapackage.json').href).toBe(`${cdnUrl}/datapackage.json`);
  expect(file(catalog.jsonFiles, 'datapackage.json').count).toBeUndefined();
});

test('boundary files pin the manifest version and count shapes', () => {
  const boundary = `${boundariesUrl}/releases/download/v1.2.3`;

  expect(file(catalog.boundaryFiles, 'provinces.geojson').href).toBe(
    `${boundary}/provinces.geojson`,
  );
  expect(file(catalog.boundaryFiles, 'provinces.geojson').count).toBe('77 shapes');
  expect(file(catalog.boundaryFiles, 'districts.geojson').count).toBe('928 shapes');
  expect(file(catalog.boundaryFiles, 'subdistricts.geojson').count).toBe('7,462 shapes');
  expect(file(catalog.boundaryFiles, 'provinces.geojson').format).toBe('GeoJSON');
  expect(file(catalog.boundaryFiles, 'boundaries.topojson').count).toBe('All 3 levels');
  expect(file(catalog.boundaryFiles, 'boundaries.topojson').format).toBe('TopoJSON');

  expect(file(catalog.boundaryFiles, 'boundaries-shapefile.zip')).toEqual({
    name: 'boundaries-shapefile.zip',
    what: 'ESRI Shapefile (.shp, .dbf, .shx, .prj, UTF-8 .cpg) for QGIS and ArcGIS',
    href: `${boundary}/boundaries-shapefile.zip`,
    format: 'Shapefile',
    count: 'All 3 levels',
    size: '9.4 MB',
  });
});

test('datawrapper files are pinned on jsDelivr or the per-province tree', () => {
  expect(file(catalog.datawrapperFiles, 'provinces.topojson').href).toBe(
    'https://cdn.jsdelivr.net/gh/GeoThai/boundaries@v1.2.3/datawrapper/provinces.topojson',
  );
  expect(file(catalog.datawrapperFiles, 'districts.topojson').count).toBe('928 shapes');
  expect(file(catalog.datawrapperFiles, 'subdistricts/{code}.topojson').count).toBe('77 files');
  expect(file(catalog.datawrapperFiles, 'subdistricts/{code}.topojson').href).toBe(
    `${boundariesUrl}/tree/v1.2.3/datawrapper/subdistricts`,
  );
});

const longName = 'ก'.repeat(70);
const provinces: Province[] = Array.from({ length: 6 }, (_, i) => ({
  code: String(10 + i),
  name_th: i === 0 ? longName : `Province ${i}`,
  name_en: `Province ${i}`,
}));
const districts: District[] = [
  { code: '1001', name_th: 'District', name_en: 'District', province_code: '10' },
];
const subdistricts: Subdistrict[] = [
  {
    code: '100101',
    name_th: 'Subdistrict',
    name_en: 'Subdistrict',
    district_code: '1001',
    province_code: '10',
    postal_codes: ['10100', '10110'],
  },
];
const abolished: AbolishedArea[] = [
  {
    code: '1000',
    name_th: 'พระนคร',
    name_en: null,
    level: 'province',
    parent_code: null,
    abolished_on: '1971-01-01',
    successors: ['100101'],
    successors_basis: 'notice',
    successors_in_force: '1972-01-01',
    successors_source: 'https://example.com/notice',
  },
];

const tables = buildPreviewTables({ datapackage, provinces, districts, subdistricts, abolished });

test('preview tables come in order with fields from the datapackage', () => {
  expect(tables.map((t) => t.id)).toEqual(['provinces', 'districts', 'subdistricts', 'abolished']);
  expect(tables[0].fields.map((f) => f.name)).toEqual(['code', 'name_th', 'name_en']);
  expect(tables[0].path).toBe('csv/provinces.csv');
  expect(tables[0].label).toBe('Provinces');
});

test('preview rows slice to the default limit but count every row', () => {
  expect(tables[0].rowsCount).toBe(6);
  expect(tables[0].rows.length).toBe(5);
});

test('preview cells truncate long strings, join arrays and blank nulls', () => {
  const longCell = tables[0].rows[0][1];
  expect(longCell.length).toBe(64);
  expect(longCell.endsWith('…')).toBe(true);
  expect(longCell.startsWith(longName.slice(0, 63))).toBe(true);

  const postal = tables[2].fields.findIndex((f) => f.name === 'postal_codes');
  expect(tables[2].rows[0][postal]).toBe('10100 10110');

  const english = tables[3].fields.findIndex((f) => f.name === 'name_en');
  expect(tables[3].rows[0][english]).toBe('');
});

test('preview supports a custom limit and a json resource fallback', () => {
  const fallback: DataPackage = {
    ...datapackage,
    resources: datapackage.resources.map((r) =>
      r.name === 'districts-csv' ? { ...r, name: 'districts-json' } : r,
    ),
  };

  const limited = buildPreviewTables({
    datapackage: fallback,
    provinces,
    districts,
    subdistricts,
    abolished,
    limit: 2,
  });

  expect(limited[0].rowsCount).toBe(6);
  expect(limited[0].rows.length).toBe(2);
  expect(limited[1].fields.map((f) => f.name)).toEqual([
    'code',
    'name_th',
    'name_en',
    'province_code',
  ]);
});
