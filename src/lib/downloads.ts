import {
  type BoundariesManifest,
  buildDownloadsCatalog,
  buildPreviewTables,
  type DownloadFile,
} from '@/utils/downloads';
import { breadcrumbs, dataCatalog, dataset, graph } from '@/utils/schema';

import {
  BOUNDARIES_URL,
  CDN_URL,
  DATA_VERSION,
  loadAbolished,
  loadData,
  ORG_URL,
  REPO_URL,
} from './data';

const RAW_DATA = `https://raw.githubusercontent.com/GeoThai/data/${DATA_VERSION}`;
const RAW_BOUNDARIES = 'https://raw.githubusercontent.com/GeoThai/boundaries';
const CC_BY_3_IGO_LICENSE = 'https://creativecommons.org/licenses/by/3.0/igo/';

const DATA_PATHS = [
  'csv/provinces.csv',
  'csv/districts.csv',
  'csv/subdistricts.csv',
  'csv/abolished.csv',
  'json/tree.json',
  'json/provinces.json',
  'json/districts.json',
  'json/subdistricts.json',
  'json/abolished.json',
  'datapackage.json',
];

const BOUNDARY_FILES = [
  'provinces.geojson',
  'districts.geojson',
  'subdistricts.geojson',
  'boundaries.topojson',
];

const DATAWRAPPER_FILES = ['provinces.topojson', 'districts.topojson'];

async function getJson<T>(url: string): Promise<T> {
  const res = await fetch(url, { signal: AbortSignal.timeout(60_000) });
  if (!res.ok) throw new Error(`HTTP ${res.status} for ${url}`);

  return (await res.json()) as T;
}

async function headSize(url: string): Promise<number | undefined> {
  try {
    const res = await fetch(url, {
      method: 'HEAD',
      redirect: 'follow',
      // Ask for uncompressed byte counts so sizes match files saved on disk and README figures.
      headers: { 'Accept-Encoding': 'identity' },
      signal: AbortSignal.timeout(15_000),
    });
    if (!res.ok) return undefined;

    const length = Number(res.headers.get('content-length'));
    return Number.isFinite(length) && length > 0 ? length : undefined;
  } catch {
    return undefined;
  }
}

async function load() {
  const [data, abolished, manifest] = await Promise.all([
    loadData(),
    loadAbolished(),
    getJson<BoundariesManifest>(`${RAW_BOUNDARIES}/main/manifest.json`),
  ]);

  const boundaryTag = `v${manifest.version}`;
  const releaseBase = `${REPO_URL}/releases/download/${DATA_VERSION}`;
  const boundaryReleaseBase = `${BOUNDARIES_URL}/releases/download/${boundaryTag}`;
  const datawrapperCdnBase = `https://cdn.jsdelivr.net/gh/GeoThai/boundaries@${boundaryTag}/datawrapper`;

  // Probe raw.githubusercontent.com for CDN files because jsDelivr omits content-length on some chunked responses.
  const probes: [string, string][] = [
    [`${releaseBase}/geothai-csv.zip`, `${releaseBase}/geothai-csv.zip`],
    [`${releaseBase}/geothai-json.zip`, `${releaseBase}/geothai-json.zip`],
    [`${releaseBase}/geothai.xlsx`, `${releaseBase}/geothai.xlsx`],
    [`${releaseBase}/geothai.sqlite`, `${releaseBase}/geothai.sqlite`],
    ...DATA_PATHS.map((path): [string, string] => [`${CDN_URL}/${path}`, `${RAW_DATA}/${path}`]),
    ...BOUNDARY_FILES.map((file): [string, string] => [
      `${boundaryReleaseBase}/${file}`,
      `${boundaryReleaseBase}/${file}`,
    ]),
    [
      `${boundaryReleaseBase}/boundaries-shapefile.zip`,
      `${boundaryReleaseBase}/boundaries-shapefile.zip`,
    ],
    ...DATAWRAPPER_FILES.map((file): [string, string] => [
      `${datawrapperCdnBase}/${file}`,
      `${RAW_BOUNDARIES}/${boundaryTag}/datawrapper/${file}`,
    ]),
  ];

  const entries = await Promise.all(
    probes.map(
      async ([href, probeUrl]): Promise<[string, number | undefined]> => [
        href,
        await headSize(probeUrl),
      ],
    ),
  );
  const sizes = Object.fromEntries(entries);

  const catalog = buildDownloadsCatalog({
    dataVersion: DATA_VERSION,
    cdnUrl: CDN_URL,
    repoUrl: REPO_URL,
    boundariesUrl: BOUNDARIES_URL,
    datapackage: data.datapackage,
    manifest,
    sizes,
  });

  const previews = buildPreviewTables({
    datapackage: data.datapackage,
    provinces: data.provinces,
    districts: data.districts,
    subdistricts: data.subdistricts,
    abolished,
  });

  return {
    datapackage: data.datapackage,
    byPostal: data.byPostal,
    manifest,
    catalog,
    previews,
  };
}

let cache: ReturnType<typeof load> | undefined;

export const loadDownloads = () => (cache ??= load());

const MEDIA_TYPES: Record<string, string> = {
  'ZIP · CSV': 'application/zip',
  'ZIP · JSON': 'application/zip',
  XLSX: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
  SQLite: 'application/vnd.sqlite3',
  CSV: 'text/csv',
  JSON: 'application/json',
  GeoJSON: 'application/geo+json',
  TopoJSON: 'application/topo+json',
  Shapefile: 'application/zip',
};

const toDistributions = (files: DownloadFile[]) =>
  files.flatMap((file) => {
    if (file.href.includes('/tree/')) return [];

    return [
      {
        format: MEDIA_TYPES[file.format] ?? 'application/octet-stream',
        url: file.href,
        name: file.name,
        ...(file.size && { contentSize: file.size }),
      },
    ];
  });

export async function downloadsLd(page: URL) {
  const { datapackage, manifest, catalog } = await loadDownloads();

  const dataDataset = dataset({
    name: datapackage.title,
    alternateName: 'ข้อมูลจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ ประเทศไทย (GeoThai)',
    description: datapackage.description,
    url: new URL('/', page).href,
    version: datapackage.version,
    created: datapackage.created,
    license: datapackage.licenses[0]?.path ?? '',
    repo: REPO_URL,
    org: ORG_URL,
    keywords: [
      'Thailand',
      'provinces',
      'districts',
      'subdistricts',
      'postal codes',
      'DOPA',
      'CSV',
      'JSON',
      'Excel',
      'XLSX',
      'SQLite',
      'ฐานข้อมูล',
      'จังหวัด',
      'อำเภอ',
      'ตำบล',
      'รหัสไปรษณีย์',
      'กรมการปกครอง',
    ],
    downloads: toDistributions([...catalog.bundles, ...catalog.csvFiles, ...catalog.jsonFiles]),
    sources: datapackage.sources.map((s) => s.path),
  });

  const boundariesDataset = dataset({
    name: 'GeoThai/boundaries',
    alternateName: 'ขอบเขตจังหวัด อำเภอ ตำบล ประเทศไทย GeoJSON และ TopoJSON (GeoThai)',
    description:
      'Administrative boundary polygons for Thailand provinces, districts and subdistricts keyed by DOPA codes, in GeoJSON and TopoJSON.',
    url: BOUNDARIES_URL,
    version: manifest.version,
    created: manifest.generated_at,
    // Separate from GeoThai/data CC BY 4.0 because COD-AB is licensed CC BY 3.0 IGO.
    license: CC_BY_3_IGO_LICENSE,
    repo: BOUNDARIES_URL,
    org: ORG_URL,
    keywords: [
      'Thailand',
      'GeoJSON',
      'TopoJSON',
      'Shapefile',
      'QGIS',
      'ArcGIS',
      'Datawrapper',
      'boundaries',
      'DOPA',
      'ขอบเขตจังหวัด',
      'ขอบเขตอำเภอ',
      'ขอบเขตตำบล',
      'ขอบเขตตำบล shapefile',
    ],
    downloads: toDistributions([...catalog.boundaryFiles, ...catalog.datawrapperFiles]),
    sources: ['https://data.humdata.org/dataset/cod-ab-tha'],
  });

  return graph(
    dataCatalog({
      name: 'GeoThai Downloads',
      alternateName: 'ดาวน์โหลดข้อมูลจังหวัด อำเภอ ตำบล รหัสไปรษณีย์ และขอบเขตแผนที่ประเทศไทย (GeoThai)',
      description:
        'Direct downloads for Thailand provinces, districts, subdistricts, postal codes (CSV UTF-8 BOM, JSON, Excel XLSX, SQLite) and administrative boundary polygons (GeoJSON, TopoJSON, Shapefile for QGIS/ArcGIS, Datawrapper) on official DOPA codes.',
      url: page.href,
      org: ORG_URL,
      datasets: [dataDataset, boundariesDataset],
    }),
    breadcrumbs([{ label: 'Home', href: '/' }, { label: 'Downloads' }], page),
  );
}
