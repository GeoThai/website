import type { DataPackage, District, Province, Subdistrict } from '@/lib/data';
import { bytes, count, num } from './format';

export type AbolishedArea = {
  code: string;
  name_th: string;
  name_en: string | null;
  level: 'province' | 'district' | 'subdistrict';
  parent_code: string | null;
  abolished_on: string;
  successors: string[];
  successors_basis: 'notice' | 'name' | null;
  successors_in_force: string | null;
  successors_source: string | null;
};

export type BoundariesManifest = {
  version: string;
  generated_at: string;
  counts: {
    provinces: number;
    districts: number;
    subdistrict_shapes: number;
    subdistricts: number;
  };
  simplify: string;
  precision: number;
  shared_shapes: string[][];
  sources: { id: string; url: string; sha256: string; as_of: string; license: string }[];
};

export type DownloadFile = {
  name: string;
  what: string;
  href: string;
  format: string;
  count?: string;
  size?: string;
};

export type PreviewTable = {
  id: 'provinces' | 'districts' | 'subdistricts' | 'abolished';
  label: string;
  path: string;
  rowsCount: number;
  fields: { name: string; type: string; description: string }[];
  rows: string[][];
};

type DownloadsCatalog = {
  bundles: DownloadFile[];
  csvFiles: DownloadFile[];
  jsonFiles: DownloadFile[];
  boundaryFiles: DownloadFile[];
  datawrapperFiles: DownloadFile[];
};

const sizeOf = (sizes: Record<string, number | undefined>, href: string) => {
  const n = sizes[href];
  return typeof n === 'number' && n > 0 ? bytes(n) : undefined;
};

export function buildDownloadsCatalog(input: {
  dataVersion: string;
  cdnUrl: string;
  repoUrl: string;
  boundariesUrl: string;
  datapackage: DataPackage;
  manifest: BoundariesManifest;
  sizes: Record<string, number | undefined>;
}): DownloadsCatalog {
  const { dataVersion, cdnUrl, repoUrl, boundariesUrl, datapackage, manifest, sizes } = input;
  const { counts } = datapackage;
  const release = `${repoUrl}/releases/download/${dataVersion}`;
  const boundary = `${boundariesUrl}/releases/download/v${manifest.version}`;
  const datawrapper = (level: string) =>
    `https://cdn.jsdelivr.net/gh/GeoThai/boundaries@v${manifest.version}/datawrapper/${level}.topojson`;

  const bundles: DownloadFile[] = [
    {
      name: 'geothai-csv.zip',
      what: 'All 4 CSV tables (UTF-8 with BOM for Excel) + datapackage.json',
      href: `${release}/geothai-csv.zip`,
      format: 'ZIP · CSV',
      size: sizeOf(sizes, `${release}/geothai-csv.zip`),
    },
    {
      name: 'geothai-json.zip',
      what: 'All JSON tables including tree.json and abolished.json',
      href: `${release}/geothai-json.zip`,
      format: 'ZIP · JSON',
      size: sizeOf(sizes, `${release}/geothai-json.zip`),
    },
    {
      name: 'geothai.xlsx',
      what: 'Excel workbook with 6 sheets (flat-joined addresses first, plus provinces, districts, subdistricts, abolished and README) and text-formatted DOPA codes',
      href: `${release}/geothai.xlsx`,
      format: 'XLSX',
      size: sizeOf(sizes, `${release}/geothai.xlsx`),
    },
    {
      name: 'geothai.sqlite',
      what: 'Single SQLite database with indexed tables, postal code lookup and flat-joined addresses view',
      href: `${release}/geothai.sqlite`,
      format: 'SQLite',
      size: sizeOf(sizes, `${release}/geothai.sqlite`),
    },
  ];

  const csvFiles: DownloadFile[] = [
    {
      name: 'provinces.csv',
      what: 'One row per province: code, Thai and English names',
      href: `${cdnUrl}/csv/provinces.csv`,
      format: 'CSV',
      count: count(counts.provinces ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/csv/provinces.csv`),
    },
    {
      name: 'districts.csv',
      what: 'One row per district: code, Thai and English names, province code',
      href: `${cdnUrl}/csv/districts.csv`,
      format: 'CSV',
      count: count(counts.districts ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/csv/districts.csv`),
    },
    {
      name: 'subdistricts.csv',
      what: 'One row per subdistrict: code, Thai and English names, parent codes and postal codes',
      href: `${cdnUrl}/csv/subdistricts.csv`,
      format: 'CSV',
      count: count(counts.subdistricts ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/csv/subdistricts.csv`),
    },
    {
      name: 'abolished.csv',
      what: 'Abolished areas with their successors and the official notice',
      href: `${cdnUrl}/csv/abolished.csv`,
      format: 'CSV',
      count: count(counts.abolished ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/csv/abolished.csv`),
    },
  ];

  const jsonFiles: DownloadFile[] = [
    {
      name: 'tree.json',
      what: 'Nested province > district > subdistrict for cascading address forms',
      href: `${cdnUrl}/json/tree.json`,
      format: 'JSON',
      count: count(counts.subdistricts ?? 0, 'subdistrict'),
      size: sizeOf(sizes, `${cdnUrl}/json/tree.json`),
    },
    {
      name: 'provinces.json',
      what: 'Provinces as an array of objects',
      href: `${cdnUrl}/json/provinces.json`,
      format: 'JSON',
      count: count(counts.provinces ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/json/provinces.json`),
    },
    {
      name: 'districts.json',
      what: 'Districts as an array of objects',
      href: `${cdnUrl}/json/districts.json`,
      format: 'JSON',
      count: count(counts.districts ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/json/districts.json`),
    },
    {
      name: 'subdistricts.json',
      what: 'Subdistricts as an array of objects',
      href: `${cdnUrl}/json/subdistricts.json`,
      format: 'JSON',
      count: count(counts.subdistricts ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/json/subdistricts.json`),
    },
    {
      name: 'abolished.json',
      what: 'Abolished areas as an array of objects',
      href: `${cdnUrl}/json/abolished.json`,
      format: 'JSON',
      count: count(counts.abolished ?? 0, 'row'),
      size: sizeOf(sizes, `${cdnUrl}/json/abolished.json`),
    },
    {
      name: 'datapackage.json',
      what: 'Frictionless Data Package metadata: field types, constraints, sources and counts',
      href: `${cdnUrl}/datapackage.json`,
      format: 'JSON',
      size: sizeOf(sizes, `${cdnUrl}/datapackage.json`),
    },
  ];

  const boundaryFiles: DownloadFile[] = [
    {
      name: 'provinces.geojson',
      what: 'Province boundaries as GeoJSON',
      href: `${boundary}/provinces.geojson`,
      format: 'GeoJSON',
      count: count(manifest.counts.provinces, 'shape'),
      size: sizeOf(sizes, `${boundary}/provinces.geojson`),
    },
    {
      name: 'districts.geojson',
      what: 'District boundaries as GeoJSON',
      href: `${boundary}/districts.geojson`,
      format: 'GeoJSON',
      count: count(manifest.counts.districts, 'shape'),
      size: sizeOf(sizes, `${boundary}/districts.geojson`),
    },
    {
      name: 'subdistricts.geojson',
      what: 'Subdistrict boundaries as GeoJSON',
      href: `${boundary}/subdistricts.geojson`,
      format: 'GeoJSON',
      count: `${num(manifest.counts.subdistrict_shapes)} shapes`,
      size: sizeOf(sizes, `${boundary}/subdistricts.geojson`),
    },
    {
      name: 'boundaries.topojson',
      what: 'All three levels in one TopoJSON',
      href: `${boundary}/boundaries.topojson`,
      format: 'TopoJSON',
      count: 'All 3 levels',
      size: sizeOf(sizes, `${boundary}/boundaries.topojson`),
    },
    {
      name: 'boundaries-shapefile.zip',
      what: 'ESRI Shapefile (.shp, .dbf, .shx, .prj, UTF-8 .cpg) for QGIS and ArcGIS',
      href: `${boundary}/boundaries-shapefile.zip`,
      format: 'Shapefile',
      count: 'All 3 levels',
      size: sizeOf(sizes, `${boundary}/boundaries-shapefile.zip`),
    },
  ];

  const datawrapperFiles: DownloadFile[] = [
    {
      name: 'provinces.topojson',
      what: 'Province boundaries sized for Datawrapper',
      href: datawrapper('provinces'),
      format: 'TopoJSON',
      count: count(manifest.counts.provinces, 'shape'),
      size: sizeOf(sizes, datawrapper('provinces')),
    },
    {
      name: 'districts.topojson',
      what: 'District boundaries sized for Datawrapper',
      href: datawrapper('districts'),
      format: 'TopoJSON',
      count: count(manifest.counts.districts, 'shape'),
      size: sizeOf(sizes, datawrapper('districts')),
    },
    {
      name: 'subdistricts/{code}.topojson',
      what: 'One lightweight subdistrict TopoJSON per province (≤ 120 kB each)',
      href: `${boundariesUrl}/tree/v${manifest.version}/datawrapper/subdistricts`,
      format: 'TopoJSON',
      count: `${num(manifest.counts.provinces)} files`,
    },
  ];

  return { bundles, csvFiles, jsonFiles, boundaryFiles, datawrapperFiles };
}

const cell = (value: unknown) => {
  if (Array.isArray(value)) return value.join(' ');
  if (value == null) return '';
  const text = String(value);
  return text.length > 64 ? `${text.slice(0, 63)}…` : text;
};

export function buildPreviewTables(input: {
  datapackage: DataPackage;
  provinces: Province[];
  districts: District[];
  subdistricts: Subdistrict[];
  abolished: AbolishedArea[];
  limit?: number;
}): PreviewTable[] {
  const { datapackage, provinces, districts, subdistricts, abolished, limit = 5 } = input;
  const sources: {
    id: PreviewTable['id'];
    label: string;
    path: string;
    rows: Record<string, unknown>[];
  }[] = [
    { id: 'provinces', label: 'Provinces', path: 'csv/provinces.csv', rows: provinces },
    { id: 'districts', label: 'Districts', path: 'csv/districts.csv', rows: districts },
    { id: 'subdistricts', label: 'Subdistricts', path: 'csv/subdistricts.csv', rows: subdistricts },
    { id: 'abolished', label: 'Abolished', path: 'csv/abolished.csv', rows: abolished },
  ];

  return sources.map(({ id, label, path, rows }) => {
    const resource =
      datapackage.resources.find((r) => r.name === `${id}-csv`) ??
      datapackage.resources.find((r) => r.name === `${id}-json`);
    const fields = (resource?.schema?.fields ?? []).map(({ name, type, description }) => ({
      name,
      type,
      description,
    }));

    return {
      id,
      label,
      path,
      rowsCount: rows.length,
      fields,
      rows: rows.slice(0, limit).map((row) => fields.map((f) => cell(row[f.name]))),
    };
  });
}
