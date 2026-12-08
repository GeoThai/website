import type { AbolishedArea } from '@/utils/downloads';
import {
  breadcrumbs,
  dataset,
  graph,
  softwareSourceCode,
  techArticle,
  webApi,
  webApplication,
} from '@/utils/schema';

export type Province = { code: string; name_th: string; name_en: string };
export type District = Province & { province_code: string };
export type Subdistrict = Province & {
  district_code: string;
  province_code: string;
  postal_codes: string[];
};

/** Set from data.version in astro.config.mjs. */
export const DATA_VERSION = import.meta.env.DATA_VERSION;

export const SITE_URL = import.meta.env.SITE;
export const ORG_URL = 'https://github.com/GeoThai';
export const REPO_URL = `${ORG_URL}/data`;
export const BOUNDARIES_URL = `${ORG_URL}/boundaries`;
/** jsDelivr serves every file of the pinned release. */
export const CDN_URL = `https://cdn.jsdelivr.net/gh/GeoThai/data@${DATA_VERSION}`;
export const releaseUrl = (version: string = DATA_VERSION) => `${REPO_URL}/releases/tag/${version}`;
export const downloadUrl = (
  kind: 'json' | 'csv' | 'xlsx' | 'sqlite',
  version: string = DATA_VERSION,
) =>
  kind === 'json' || kind === 'csv'
    ? `${REPO_URL}/releases/download/${version}/geothai-${kind}.zip`
    : `${REPO_URL}/releases/download/${version}/geothai.${kind}`;
export const boundariesDownloadUrl = (file: string) =>
  `${BOUNDARIES_URL}/releases/latest/download/${file}`;

async function raw(path: string) {
  const url = `https://raw.githubusercontent.com/GeoThai/data/${DATA_VERSION}/${path}`;
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`GeoThai/data ${DATA_VERSION}: HTTP ${res.status} for ${path}`);
  return res;
}

const get = async <T>(path: string) => (await (await raw(path)).json()) as T;

export type Field = {
  name: string;
  type: string;
  description: string;
  constraints?: { required?: boolean; pattern?: string; enum?: string[] };
};
export type DataPackage = {
  title: string;
  description: string;
  version: string;
  created: string;
  licenses: { name: string; path: string }[];
  sources: { title: string; path: string }[];
  counts: Record<string, number>;
  resources: { name: string; path: string; format: string; schema?: { fields: Field[] } }[];
};

async function load() {
  const [provinces, districts, subdistricts, datapackage] = await Promise.all([
    get<Province[]>('json/provinces.json'),
    get<District[]>('json/districts.json'),
    get<Subdistrict[]>('json/subdistricts.json'),
    get<DataPackage>('datapackage.json'),
  ]);
  const provinceBy = new Map(provinces.map((p) => [p.code, p]));
  const districtBy = new Map(districts.map((d) => [d.code, d]));
  const byPostal = new Map<string, Subdistrict[]>();
  for (const s of subdistricts) {
    for (const code of s.postal_codes) byPostal.set(code, [...(byPostal.get(code) ?? []), s]);
  }
  return {
    provinces,
    districts,
    subdistricts,
    datapackage,
    provinceBy,
    districtBy,
    byPostal: new Map([...byPostal].sort(([a], [b]) => a.localeCompare(b))),
  };
}

export type Data = Awaited<ReturnType<typeof load>>;

let cache: ReturnType<typeof load> | undefined;

export const loadData = () => (cache ??= load());

let abolishedCache: Promise<AbolishedArea[]> | undefined;

export const loadAbolished = () => (abolishedCache ??= get<AbolishedArea[]>('json/abolished.json'));

/** The province and district a subdistrict sits in. Throws if the data has a gap. */
export function parentsOf(s: Subdistrict, { provinceBy, districtBy }: Data) {
  const province = provinceBy.get(s.province_code);
  const district = districtBy.get(s.district_code);
  if (!province || !district) throw new Error(`subdistrict ${s.code}: parent missing`);
  return { province, district };
}

/** Every postal code of these subdistricts, once each, sorted. */
export const postalCodes = (subs: Subdistrict[]) =>
  [...new Set(subs.flatMap((s) => s.postal_codes))].sort();

/** The place the home page shows before a search: Bangkok's first subdistrict. */
export async function startPlace() {
  const code = '100101';
  const { provinces, districts, subdistricts } = await loadData();
  const subdistrict = subdistricts.find((s) => s.code === code);
  const district = districts.find((d) => d.code === subdistrict?.district_code);
  const province = provinces.find((p) => p.code === subdistrict?.province_code);
  if (!subdistrict || !district || !province) {
    throw new Error(
      `start place ${code} or its parents are missing from GeoThai/data ${DATA_VERSION}`,
    );
  }
  return { province, district, subdistrict };
}

export const loadChangelog = async () => (await raw('CHANGELOG.md')).text();

const DATASET_KEYWORDS = [
  'Thailand',
  'provinces',
  'districts',
  'subdistricts',
  'postal codes',
  'DOPA',
  'open data',
  'จังหวัด',
  'อำเภอ',
  'ตำบล',
  'รหัสไปรษณีย์',
  'กรมการปกครอง',
  'CSV',
  'JSON',
  'Excel',
  'XLSX',
  'SQLite',
  'GeoJSON',
  'TopoJSON',
  'Shapefile',
];

const MIT_LICENSE = 'https://opensource.org/licenses/MIT';
const CC_BY_4_LICENSE = 'https://creativecommons.org/licenses/by/4.0/';
const CC_BY_3_IGO_LICENSE = 'https://creativecommons.org/licenses/by/3.0/igo/';

const addressKitSoftware = () =>
  softwareSourceCode({
    name: '@geothai/address-kit',
    description:
      'Thai address forms on DOPA codes with cascading selects, postal-first autofill, autocomplete, custom elements and React 19 hooks.',
    codeRepository: `${ORG_URL}/npm-packages`,
    programmingLanguage: ['TypeScript', 'JavaScript'],
    url: 'https://www.npmjs.com/package/@geothai/address-kit',
    license: [MIT_LICENSE, CC_BY_4_LICENSE],
  });

export const addressKitLd = (page: URL) =>
  graph(
    addressKitSoftware(),
    webApplication({
      name: 'GeoThai Address Kit Playground',
      alternateName: 'ทดลองฟอร์มจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ไทย',
      description:
        'Try Thai address autocomplete, cascading selects, postal-first autofill and abolished DOPA code resolution in the browser.',
      url: page.href,
    }),
    breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Address Kit' }], page),
  );

/** schema.org Dataset for the pinned release, built from its datapackage.json. */
export async function datasetLd() {
  const { datapackage } = await loadData();

  const boundaries = dataset({
    name: 'GeoThai/boundaries',
    alternateName: 'ขอบเขตจังหวัด อำเภอ ตำบล ประเทศไทย GeoJSON และ TopoJSON (GeoThai)',
    description:
      'Administrative boundary polygons for Thailand provinces, districts and subdistricts keyed by DOPA codes, in GeoJSON and TopoJSON.',
    url: BOUNDARIES_URL,
    version: datapackage.version,
    created: datapackage.created,
    // Separate from GeoThai/data CC BY 4.0 because COD-AB is licensed CC BY 3.0 IGO.
    license: CC_BY_3_IGO_LICENSE,
    repo: BOUNDARIES_URL,
    org: ORG_URL,
    keywords: [
      'Thailand',
      'GeoJSON',
      'TopoJSON',
      'Shapefile',
      'boundaries',
      'provinces',
      'districts',
      'subdistricts',
      'DOPA',
      'ขอบเขตจังหวัด',
      'ขอบเขตอำเภอ',
      'ขอบเขตตำบล',
    ],
    downloads: [
      { format: 'application/geo+json', url: boundariesDownloadUrl('provinces.geojson') },
      { format: 'application/geo+json', url: boundariesDownloadUrl('districts.geojson') },
      { format: 'application/geo+json', url: boundariesDownloadUrl('subdistricts.geojson') },
      { format: 'application/topo+json', url: boundariesDownloadUrl('boundaries.topojson') },
      { format: 'application/zip', url: boundariesDownloadUrl('boundaries-shapefile.zip') },
    ],
    sources: ['https://data.humdata.org/dataset/cod-ab-tha'],
  });

  return dataset({
    name: datapackage.title,
    alternateName: 'ข้อมูลจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ ประเทศไทย (GeoThai)',
    description: datapackage.description,
    url: new URL('/', SITE_URL).href,
    version: datapackage.version,
    created: datapackage.created,
    license: datapackage.licenses[0]?.path ?? '',
    repo: REPO_URL,
    org: ORG_URL,
    keywords: DATASET_KEYWORDS,
    downloads: [
      { format: 'application/zip', url: downloadUrl('json') },
      { format: 'application/zip', url: downloadUrl('csv') },
      {
        format: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
        url: downloadUrl('xlsx'),
      },
      { format: 'application/vnd.sqlite3', url: downloadUrl('sqlite') },
      { format: 'text/csv', url: `${CDN_URL}/csv/subdistricts.csv` },
      { format: 'application/json', url: `${CDN_URL}/json/tree.json` },
    ],
    sources: datapackage.sources.map((s) => s.path),
    hasPart: [boundaries],
  });
}

export async function docsLd(page: URL) {
  const { datapackage } = await loadData();

  return graph(
    techArticle({
      headline: 'Docs: JSON, CSV, @geothai/core & DOPA codes',
      alternativeHeadline: 'คู่มือชุดข้อมูลจังหวัด อำเภอ ตำบล รหัสไปรษณีย์ไทย (DOPA) และแพ็กเกจ GeoThai',
      description:
        'Files, formats, DOPA codes, JavaScript and Python packages, Excel-ready UTF-8 BOM CSV downloads, and GeoJSON/TopoJSON boundaries for Thailand.',
      url: page.href,
      dateModified: datapackage.created,
      org: ORG_URL,
    }),
    softwareSourceCode({
      name: '@geothai/core',
      description:
        'Thailand provinces, districts, subdistricts and postal codes for JavaScript and TypeScript with DOPA code lookup, search and address matching.',
      codeRepository: `${ORG_URL}/npm-packages`,
      programmingLanguage: ['TypeScript', 'JavaScript'],
      url: 'https://www.npmjs.com/package/@geothai/core',
      license: [MIT_LICENSE, CC_BY_4_LICENSE],
    }),
    softwareSourceCode({
      name: 'geothai',
      description:
        'Thailand provinces, districts, subdistricts and postal codes for Python with DOPA code lookup, search and address matching.',
      codeRepository: `${ORG_URL}/python-library`,
      programmingLanguage: 'Python',
      url: 'https://pypi.org/project/geothai/',
      license: [MIT_LICENSE, CC_BY_4_LICENSE],
    }),
    softwareSourceCode({
      name: '@geothai/maps',
      description:
        'Projected SVG choropleth maps for Thailand provinces, districts and subdistricts keyed by DOPA codes.',
      codeRepository: `${ORG_URL}/maps`,
      programmingLanguage: ['TypeScript', 'JavaScript'],
      url: 'https://www.npmjs.com/package/@geothai/maps',
      license: [MIT_LICENSE, CC_BY_3_IGO_LICENSE],
    }),
    addressKitSoftware(),
    breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Docs' }], page),
  );
}

export const mapLd = (page: URL) =>
  graph(
    webApplication({
      name: 'GeoThai Map',
      alternateName: 'ทำแผนที่จังหวัดและอำเภอไทยจากตาราง (GeoThai Map)',
      description:
        'Paste a table of Thai province or district names and numbers to match official DOPA codes, draw a choropleth map, and export Codes CSV, SVG, or Datawrapper TopoJSON entirely in the browser.',
      url: page.href,
    }),
    breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Map' }], page),
  );

export const matchLd = (page: URL) =>
  graph(
    webApplication({
      name: 'GeoThai Match',
      alternateName: 'เติมรหัสตำบล อำเภอ จังหวัด (DOPA) จากไฟล์ CSV (GeoThai Match)',
      description:
        'Upload or paste a CSV table of Thai subdistrict, district and province names to attach official 6-digit DOPA codes, resolve ambiguous or abolished areas, and export UTF-8 BOM CSV entirely in the browser.',
      url: page.href,
    }),
    breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Match' }], page),
  );

export const apiLd = (page: URL) =>
  graph(
    webApi({
      name: 'GeoThai Static HTTP API (v1)',
      alternateName: 'API ข้อมูลจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ประเทศไทย (GeoThai)',
      description:
        'Free, read-only static JSON HTTP API for Thailand provinces, districts, subdistricts, postal codes and abolished areas on official DOPA codes, with OpenAPI 3.1 spec and CORS enabled.',
      url: new URL('/api/v1/meta.json', page).href,
      documentation: page.href,
      license: CC_BY_4_LICENSE,
      org: ORG_URL,
    }),
    breadcrumbs([{ label: 'Home', href: '/' }, { label: 'API' }], page),
  );
