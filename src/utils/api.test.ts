import { describe, expect, test } from 'bun:test';
import { readFileSync } from 'node:fs';

import type { DataPackage, District, Province, Subdistrict } from '@/lib/data';

import {
  API_HEADERS,
  API_VERSION,
  buildAbolishedPayload,
  buildDistrictDetailPayload,
  buildDistrictSubdistrictsPayload,
  buildMetaPayload,
  buildOpenApiSpec,
  buildPostalCodePayload,
  buildProvinceDetailPayload,
  buildProvinceDistrictsPayload,
  buildProvincesPayload,
  jsonResponse,
  normalizeApiPath,
} from './api';
import type { AbolishedArea } from './downloads';

const DATA_VERSION = '2026-01-01';

const datapackage: DataPackage = {
  title: 'GeoThai',
  description: 'Thailand administrative divisions',
  version: DATA_VERSION,
  created: '2026-01-01',
  licenses: [{ name: 'CC-BY-4.0', path: 'https://creativecommons.org/licenses/by/4.0/' }],
  sources: [],
  counts: { provinces: 77, districts: 928, subdistricts: 7436, abolished: 12 },
  resources: [],
};

const bangkok: Province = { code: '10', name_th: 'กรุงเทพมหานคร', name_en: 'Bangkok' };
const phuket: Province = { code: '83', name_th: 'ภูเก็ต', name_en: 'Phuket' };
const surat: Province = { code: '84', name_th: 'สุราษฎร์ธานี', name_en: 'Surat Thani' };

const district1001: District = {
  code: '1001',
  name_th: 'พระนคร',
  name_en: 'Phra Nakhon',
  province_code: '10',
};
const district8301: District = {
  code: '8301',
  name_th: 'เมืองภูเก็ต',
  name_en: 'Mueang Phuket',
  province_code: '83',
};
const district8401: District = {
  code: '8401',
  name_th: 'ดอนสัก',
  name_en: 'Don Sak',
  province_code: '84',
};
const district8405: District = {
  code: '8405',
  name_th: 'เมืองสุราษฎร์ธานี',
  name_en: 'Mueang Surat Thani',
  province_code: '84',
};

const subdistrict = (
  code: string,
  district_code: string,
  province_code: string,
  postal_codes: string[],
): Subdistrict => ({
  code,
  name_th: `ตำบล ${code}`,
  name_en: `Subdistrict ${code}`,
  district_code,
  province_code,
  postal_codes,
});

const sub100101 = subdistrict('100101', '1001', '10', ['10200']);
const sub830101 = subdistrict('830101', '8301', '83', ['83100', '84000']);
const sub840101 = subdistrict('840101', '8401', '84', ['84100']);
const sub840501 = subdistrict('840501', '8405', '84', ['84000', '84100']);
const sub840502 = subdistrict('840502', '8405', '84', ['84000']);

const districts = [district8405, district8401, district8301, district1001];
const subdistricts = [sub840502, sub840501, sub840101, sub830101, sub100101];

const districtBy = new Map(districts.map((d) => [d.code, d]));
const provinceBy = new Map([bangkok, phuket, surat].map((p) => [p.code, p]));

const abolished: AbolishedArea[] = [
  {
    code: '1001',
    name_th: 'พระนคร',
    name_en: null,
    level: 'province',
    parent_code: null,
    abolished_on: '1932-04-01',
    successors: ['100101'],
    successors_basis: null,
    successors_in_force: null,
    successors_source: null,
  },
];

const collectRefs = (value: unknown, refs: string[] = []): string[] => {
  if (Array.isArray(value)) {
    for (const item of value) collectRefs(item, refs);
  } else if (typeof value === 'object' && value !== null) {
    for (const [key, child] of Object.entries(value)) {
      if (key === '$ref' && typeof child === 'string') refs.push(child);
      else collectRefs(child, refs);
    }
  }
  return refs;
};

describe('buildMetaPayload', () => {
  test('returns the full envelope and endpoint directory', () => {
    const payload = buildMetaPayload({ datapackage, postalCodeCount: 976 });

    expect(payload).toEqual({
      api_version: API_VERSION,
      data_version: DATA_VERSION,
      created: '2026-01-01',
      license: 'CC-BY-4.0',
      license_url: 'https://creativecommons.org/licenses/by/4.0/',
      openapi: '/api/v1/openapi.json',
      counts: {
        provinces: 77,
        districts: 928,
        subdistricts: 7436,
        postal_codes: 976,
        abolished: 12,
      },
      endpoints: {
        provinces: '/api/v1/provinces.json',
        province: '/api/v1/provinces/{code}.json',
        districts: '/api/v1/provinces/{code}/districts.json',
        district: '/api/v1/districts/{code}.json',
        subdistricts: '/api/v1/districts/{code}/subdistricts.json',
        postal_code: '/api/v1/postal-codes/{code}.json',
        abolished: '/api/v1/abolished.json',
      },
    });
  });

  test('falls back to CC-BY-4.0 when the data package has no licence', () => {
    const payload = buildMetaPayload({
      datapackage: { ...datapackage, licenses: [] },
      postalCodeCount: 0,
    });

    expect(payload.license).toBe('CC-BY-4.0');
    expect(payload.license_url).toBe('https://creativecommons.org/licenses/by/4.0/');
  });

  test('zeroes counts the data package does not provide', () => {
    const payload = buildMetaPayload({
      datapackage: { ...datapackage, counts: {} },
      postalCodeCount: 5,
    });

    expect(payload.counts).toEqual({
      provinces: 0,
      districts: 0,
      subdistricts: 0,
      postal_codes: 5,
      abolished: 0,
    });
  });
});

describe('buildProvincesPayload', () => {
  test('sorts provinces by code without mutating the input', () => {
    const input = [surat, bangkok, phuket];
    const payload = buildProvincesPayload(DATA_VERSION, input);

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.data.map((p) => p.code)).toEqual(['10', '83', '84']);
    expect(input.map((p) => p.code)).toEqual(['84', '10', '83']);
  });
});

describe('buildProvinceDetailPayload', () => {
  test('counts only children of the province and sorts unique postal codes', () => {
    const payload = buildProvinceDetailPayload({
      dataVersion: DATA_VERSION,
      province: surat,
      districts,
      subdistricts,
    });

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.data).toEqual({
      ...surat,
      district_count: 2,
      subdistrict_count: 3,
      postal_codes: ['84000', '84100'],
      districts_url: '/api/v1/provinces/84/districts.json',
    });
  });

  test('returns zero counts and empty postal codes for a childless province', () => {
    const payload = buildProvinceDetailPayload({
      dataVersion: DATA_VERSION,
      province: { code: '99', name_th: 'ทดสอบ', name_en: 'Test' },
      districts,
      subdistricts,
    });

    expect(payload.data.district_count).toBe(0);
    expect(payload.data.subdistrict_count).toBe(0);
    expect(payload.data.postal_codes).toEqual([]);
  });
});

describe('buildProvinceDistrictsPayload', () => {
  test('filters districts by province and sorts by code', () => {
    const payload = buildProvinceDistrictsPayload({
      dataVersion: DATA_VERSION,
      province: surat,
      districts,
    });

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.province).toBe(surat);
    expect(payload.data.map((d) => d.code)).toEqual(['8401', '8405']);
  });
});

describe('buildDistrictDetailPayload', () => {
  test('counts only children of the district and sorts unique postal codes', () => {
    const payload = buildDistrictDetailPayload({
      dataVersion: DATA_VERSION,
      province: surat,
      district: district8405,
      subdistricts,
    });

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.province).toBe(surat);
    expect(payload.data).toEqual({
      ...district8405,
      subdistrict_count: 2,
      postal_codes: ['84000', '84100'],
      subdistricts_url: '/api/v1/districts/8405/subdistricts.json',
    });
  });
});

describe('buildDistrictSubdistrictsPayload', () => {
  test('filters subdistricts by district, sorts by code and keeps context', () => {
    const payload = buildDistrictSubdistrictsPayload({
      dataVersion: DATA_VERSION,
      province: surat,
      district: district8405,
      subdistricts,
    });

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.province).toBe(surat);
    expect(payload.district).toBe(district8405);
    expect(payload.data.map((s) => s.code)).toEqual(['840501', '840502']);
  });
});

describe('buildPostalCodePayload', () => {
  test('handles a postal code spanning multiple provinces', () => {
    const payload = buildPostalCodePayload({
      dataVersion: DATA_VERSION,
      postalCode: '84000',
      subdistricts,
      districtBy,
      provinceBy,
    });

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.postal_code).toBe('84000');
    expect(payload.provinces.map((p) => p.code)).toEqual(['83', '84']);
    expect(payload.data.map((s) => s.code)).toEqual(['830101', '840501', '840502']);

    for (const item of payload.data) {
      expect(item.district.code).toBe(item.district_code);
      expect(item.province.code).toBe(item.province_code);
      expect(item.postal_codes).toContain('84000');
    }
  });

  test('filters defensively when the caller passes every subdistrict', () => {
    const payload = buildPostalCodePayload({
      dataVersion: DATA_VERSION,
      postalCode: '10200',
      subdistricts,
      districtBy,
      provinceBy,
    });

    expect(payload.provinces.map((p) => p.code)).toEqual(['10']);
    expect(payload.data.map((s) => s.code)).toEqual(['100101']);
  });

  test('throws when a parent district or province is missing', () => {
    expect(() =>
      buildPostalCodePayload({
        dataVersion: DATA_VERSION,
        postalCode: '84000',
        subdistricts,
        districtBy: new Map(),
        provinceBy,
      }),
    ).toThrow('subdistrict 830101: parent missing');
  });
});

describe('buildAbolishedPayload', () => {
  test('wraps the abolished areas unchanged', () => {
    const payload = buildAbolishedPayload(DATA_VERSION, abolished);

    expect(payload.api_version).toBe(API_VERSION);
    expect(payload.data_version).toBe(DATA_VERSION);
    expect(payload.data).toBe(abolished);
  });
});

describe('jsonResponse', () => {
  test('returns a 200 JSON response with the API content type', async () => {
    const response = jsonResponse({ hello: 'world' });

    expect(response.status).toBe(200);
    expect(response.headers.get('Content-Type')).toBe(API_HEADERS['Content-Type']);
    expect(await response.json()).toEqual({ hello: 'world' });
  });
});

describe('buildOpenApiSpec', () => {
  const spec = buildOpenApiSpec({
    siteUrl: 'https://geothai.org/',
    dataVersion: DATA_VERSION,
  });

  test('uses OpenAPI 3.1.0 with a trailing-slash-free server', () => {
    expect(spec.openapi).toBe('3.1.0');
    expect(spec.info.version).toBe(DATA_VERSION);
    expect(spec.info.license).toEqual({
      name: 'CC-BY-4.0',
      url: 'https://creativecommons.org/licenses/by/4.0/',
    });
    expect(spec.servers[0]?.url).toBe('https://geothai.org');
    expect(spec.servers[0]?.description).toBe('GeoThai static edge');
  });

  test('allows overriding the licence', () => {
    const custom = buildOpenApiSpec({
      siteUrl: 'https://example.dev/',
      dataVersion: '1.0.0',
      licenseName: 'MIT',
      licenseUrl: 'https://opensource.org/licenses/MIT',
    });

    expect(custom.info.license).toEqual({
      name: 'MIT',
      url: 'https://opensource.org/licenses/MIT',
    });
    expect(custom.servers[0]?.url).toBe('https://example.dev');
  });

  test('covers all eight endpoints with unique operation ids and 200 responses', () => {
    const expectedPaths = [
      '/api/v1/meta.json',
      '/api/v1/provinces.json',
      '/api/v1/provinces/{code}.json',
      '/api/v1/provinces/{code}/districts.json',
      '/api/v1/districts/{code}.json',
      '/api/v1/districts/{code}/subdistricts.json',
      '/api/v1/postal-codes/{code}.json',
      '/api/v1/abolished.json',
    ];

    expect(Object.keys(spec.paths).sort()).toEqual([...expectedPaths].sort());

    const operationIds = new Set<string>();
    const entries = Object.entries(spec.paths) as [
      string,
      { get: { operationId: string; summary: string; responses: Record<string, unknown> } },
    ][];

    for (const [path, item] of entries) {
      expect(item.get.operationId).toBeTruthy();
      expect(item.get.summary).toBeTruthy();
      expect(item.get.responses['200']).toBeDefined();
      expect(operationIds.has(item.get.operationId)).toBe(false);
      operationIds.add(item.get.operationId);
      expect(path.startsWith('/api/v1/')).toBe(true);
    }
  });

  test('documents parameter patterns, Thai examples and 404 responses', () => {
    const cases = [
      ['/api/v1/provinces/{code}.json', '^[0-9]{2}$', '84'],
      ['/api/v1/provinces/{code}/districts.json', '^[0-9]{2}$', '84'],
      ['/api/v1/districts/{code}.json', '^[0-9]{4}$', '8405'],
      ['/api/v1/districts/{code}/subdistricts.json', '^[0-9]{4}$', '8405'],
      ['/api/v1/postal-codes/{code}.json', '^[0-9]{5}$', '10200'],
    ] as const;

    for (const [path, pattern, example] of cases) {
      const operation = spec.paths[path].get;
      const parameter = operation.parameters[0];

      expect(parameter?.schema.pattern).toBe(pattern);
      expect(parameter?.schema.example).toBe(example);
      expect(parameter?.required).toBe(true);
      expect(operation.responses[404]).toBeDefined();
    }
  });

  test('has no 404 on collection endpoints', () => {
    const responses = (path: keyof typeof spec.paths) =>
      spec.paths[path].get.responses as Record<string, unknown>;

    expect(responses('/api/v1/meta.json')['404']).toBeUndefined();
    expect(responses('/api/v1/provinces.json')['404']).toBeUndefined();
    expect(responses('/api/v1/abolished.json')['404']).toBeUndefined();
  });

  test('defines every schema and resolves every $ref', () => {
    const schemaNames = Object.keys(spec.components.schemas);

    for (const name of [
      'Province',
      'District',
      'Subdistrict',
      'EnrichedSubdistrict',
      'AbolishedArea',
      'ProvinceDetail',
      'DistrictDetail',
      'MetaResponse',
      'ProvincesResponse',
      'ProvinceDetailResponse',
      'ProvinceDistrictsResponse',
      'DistrictDetailResponse',
      'DistrictSubdistrictsResponse',
      'PostalCodeResponse',
      'AbolishedResponse',
    ]) {
      expect(schemaNames).toContain(name);
    }

    const refs = [...collectRefs(spec.paths), ...collectRefs(spec.components.schemas)];

    expect(refs.length).toBeGreaterThan(0);

    for (const value of refs) {
      expect(value.startsWith('#/components/schemas/')).toBe(true);
      expect(schemaNames).toContain(value.replace('#/components/schemas/', ''));
    }
  });
});

describe('normalizeApiPath', () => {
  const baseOrigin = 'https://geothai.fasu.dev';
  const localOrigin = 'http://127.0.0.1:8788';

  test('accepts relative, bare and same-origin /api/v1/ endpoint paths', () => {
    expect(normalizeApiPath('/api/v1/meta.json', baseOrigin, localOrigin)).toBe(
      '/api/v1/meta.json',
    );
    expect(normalizeApiPath('api/v1/provinces/10.json', baseOrigin, localOrigin)).toBe(
      '/api/v1/provinces/10.json',
    );
    expect(
      normalizeApiPath(
        'https://geothai.fasu.dev/api/v1/postal-codes/10200.json',
        baseOrigin,
        localOrigin,
      ),
    ).toBe('/api/v1/postal-codes/10200.json');
    expect(
      normalizeApiPath('http://127.0.0.1:8788/api/v1/districts/8405.json', baseOrigin, localOrigin),
    ).toBe('/api/v1/districts/8405.json');
  });

  test('rejects /api/, bare /api/v1/, traversal and external origins', () => {
    expect(normalizeApiPath('', baseOrigin, localOrigin)).toBeNull();
    expect(normalizeApiPath('/api/', baseOrigin, localOrigin)).toBeNull();
    expect(normalizeApiPath('/api', baseOrigin, localOrigin)).toBeNull();
    expect(normalizeApiPath('/api/index.html', baseOrigin, localOrigin)).toBeNull();
    expect(normalizeApiPath('/api/v1/', baseOrigin, localOrigin)).toBeNull();
    expect(normalizeApiPath('https://geothai.fasu.dev/api/', baseOrigin, localOrigin)).toBeNull();
    expect(
      normalizeApiPath('https://evil.example/api/v1/meta.json', baseOrigin, localOrigin),
    ).toBeNull();
    expect(normalizeApiPath('/api/v1/../../index.html', baseOrigin, localOrigin)).toBeNull();
  });
});

describe('public/_headers /api/v1/* rule', () => {
  test('sets CORS and Cache-Control without overriding Content-Type on 404 HTML', () => {
    const headersFile = readFileSync(new URL('../../public/_headers', import.meta.url), 'utf8');
    const block = headersFile
      .trim()
      .split(/\n\s*\n/)
      .find((section) => section.startsWith('/api/v1/*\n'));

    expect(block).toBeDefined();
    expect(block).toContain('Access-Control-Allow-Origin: *');
    expect(block).toContain('Cache-Control: public, max-age=3600, stale-while-revalidate=86400');
    expect(block).not.toContain('Content-Type');
  });
});
