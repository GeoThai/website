import type { DataPackage, District, Province, Subdistrict } from '@/lib/data';

import type { AbolishedArea } from './downloads';

export const API_VERSION = '1' as const;
export const API_HEADERS = { 'Content-Type': 'application/json; charset=utf-8' } as const;

type ProvinceDetail = Province & {
  district_count: number;
  subdistrict_count: number;
  postal_codes: string[];
  districts_url: string;
};

type DistrictDetail = District & {
  subdistrict_count: number;
  postal_codes: string[];
  subdistricts_url: string;
};

type EnrichedSubdistrict = Subdistrict & {
  district: District;
  province: Province;
};

const DEFAULT_LICENSE = 'CC-BY-4.0';
const DEFAULT_LICENSE_URL = 'https://creativecommons.org/licenses/by/4.0/';

const byCode = (a: { code: string }, b: { code: string }) => a.code.localeCompare(b.code);
const sortedByCode = <T extends { code: string }>(items: T[]) => [...items].sort(byCode);
const uniqueSorted = (values: string[]) => [...new Set(values)].sort();

export const jsonResponse = (payload: unknown): Response =>
  new Response(JSON.stringify(payload), { headers: API_HEADERS });

export function normalizeApiPath(
  raw: string,
  baseSiteOrigin: string,
  currentOrigin: string,
): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;

  let parsed: URL;
  if (/^https?:\/\//i.test(trimmed) || trimmed.startsWith('//')) {
    try {
      parsed = new URL(trimmed, currentOrigin);
    } catch {
      return null;
    }
    if (parsed.origin !== currentOrigin && parsed.origin !== baseSiteOrigin) {
      return null;
    }
  } else if (trimmed.startsWith('/')) {
    try {
      parsed = new URL(trimmed, currentOrigin);
    } catch {
      return null;
    }
  } else if (trimmed.startsWith('api/')) {
    try {
      parsed = new URL(`/${trimmed}`, currentOrigin);
    } catch {
      return null;
    }
  } else {
    return null;
  }

  if (!parsed.pathname.startsWith('/api/v1/') || parsed.pathname === '/api/v1/') return null;
  return `${parsed.pathname}${parsed.search}`;
}

export function buildMetaPayload(input: { datapackage: DataPackage; postalCodeCount: number }) {
  const { datapackage, postalCodeCount } = input;

  return {
    api_version: API_VERSION,
    data_version: datapackage.version,
    created: datapackage.created,
    license: datapackage.licenses[0]?.name ?? DEFAULT_LICENSE,
    license_url: datapackage.licenses[0]?.path ?? DEFAULT_LICENSE_URL,
    openapi: '/api/v1/openapi.json',
    counts: {
      provinces: datapackage.counts.provinces ?? 0,
      districts: datapackage.counts.districts ?? 0,
      subdistricts: datapackage.counts.subdistricts ?? 0,
      postal_codes: postalCodeCount,
      abolished: datapackage.counts.abolished ?? 0,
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
  };
}

export function buildProvincesPayload(dataVersion: string, provinces: Province[]) {
  return {
    api_version: API_VERSION,
    data_version: dataVersion,
    data: sortedByCode(provinces),
  };
}

export function buildProvinceDetailPayload(input: {
  dataVersion: string;
  province: Province;
  districts: District[];
  subdistricts: Subdistrict[];
}) {
  const { dataVersion, province, districts, subdistricts } = input;
  const provinceDistricts = districts.filter((d) => d.province_code === province.code);
  const provinceSubdistricts = subdistricts.filter((s) => s.province_code === province.code);

  const data: ProvinceDetail = {
    ...province,
    district_count: provinceDistricts.length,
    subdistrict_count: provinceSubdistricts.length,
    postal_codes: uniqueSorted(provinceSubdistricts.flatMap((s) => s.postal_codes)),
    districts_url: `/api/v1/provinces/${province.code}/districts.json`,
  };

  return { api_version: API_VERSION, data_version: dataVersion, data };
}

export function buildProvinceDistrictsPayload(input: {
  dataVersion: string;
  province: Province;
  districts: District[];
}) {
  const { dataVersion, province, districts } = input;
  const data = sortedByCode(districts.filter((d) => d.province_code === province.code));

  return { api_version: API_VERSION, data_version: dataVersion, province, data };
}

export function buildDistrictDetailPayload(input: {
  dataVersion: string;
  province: Province;
  district: District;
  subdistricts: Subdistrict[];
}) {
  const { dataVersion, province, district, subdistricts } = input;
  const districtSubdistricts = subdistricts.filter((s) => s.district_code === district.code);

  const data: DistrictDetail = {
    ...district,
    subdistrict_count: districtSubdistricts.length,
    postal_codes: uniqueSorted(districtSubdistricts.flatMap((s) => s.postal_codes)),
    subdistricts_url: `/api/v1/districts/${district.code}/subdistricts.json`,
  };

  return { api_version: API_VERSION, data_version: dataVersion, province, data };
}

export function buildDistrictSubdistrictsPayload(input: {
  dataVersion: string;
  province: Province;
  district: District;
  subdistricts: Subdistrict[];
}) {
  const { dataVersion, province, district, subdistricts } = input;
  const data = sortedByCode(subdistricts.filter((s) => s.district_code === district.code));

  return { api_version: API_VERSION, data_version: dataVersion, province, district, data };
}

export function buildPostalCodePayload(input: {
  dataVersion: string;
  postalCode: string;
  subdistricts: Subdistrict[];
  districtBy: Map<string, District>;
  provinceBy: Map<string, Province>;
}) {
  const { dataVersion, postalCode, subdistricts, districtBy, provinceBy } = input;

  const data: EnrichedSubdistrict[] = sortedByCode(
    subdistricts.filter((s) => s.postal_codes.includes(postalCode)),
  ).map((s) => {
    const district = districtBy.get(s.district_code);
    const province = provinceBy.get(s.province_code);
    if (!district || !province) throw new Error(`subdistrict ${s.code}: parent missing`);
    return { ...s, district, province };
  });

  const provinces = sortedByCode([
    ...new Map(data.map((item) => [item.province.code, item.province])).values(),
  ]);

  return {
    api_version: API_VERSION,
    data_version: dataVersion,
    postal_code: postalCode,
    provinces,
    data,
  };
}

export function buildAbolishedPayload(dataVersion: string, abolished: AbolishedArea[]) {
  return { api_version: API_VERSION, data_version: dataVersion, data: abolished };
}

const ref = (name: string) => ({ $ref: `#/components/schemas/${name}` });

const jsonContent = (name: string) => ({
  'application/json': { schema: ref(name) },
});

const okResponse = (name: string) => ({ description: 'OK', content: jsonContent(name) });

const notFoundResponse = {
  description: 'Code not found (static 404)',
};

const codeParameter = (pattern: string, example: string, description = 'Official DOPA code') => ({
  name: 'code',
  in: 'path',
  required: true,
  description,
  schema: { type: 'string', pattern, example },
});

export function buildOpenApiSpec(input: {
  siteUrl: string;
  dataVersion: string;
  licenseName?: string;
  licenseUrl?: string;
}) {
  const { siteUrl, dataVersion } = input;
  const licenseName = input.licenseName ?? DEFAULT_LICENSE;
  const licenseUrl = input.licenseUrl ?? DEFAULT_LICENSE_URL;

  const schemas = {
    Province: {
      type: 'object',
      required: ['code', 'name_th', 'name_en'],
      properties: {
        code: { type: 'string', pattern: '^[0-9]{2}$', example: '84' },
        name_th: { type: 'string', example: 'สุราษฎร์ธานี' },
        name_en: { type: 'string', example: 'Surat Thani' },
      },
    },
    District: {
      type: 'object',
      required: ['code', 'name_th', 'name_en', 'province_code'],
      properties: {
        code: { type: 'string', pattern: '^[0-9]{4}$', example: '8405' },
        name_th: { type: 'string', example: 'เกาะพะงัน' },
        name_en: { type: 'string', example: 'Ko Pha-ngan' },
        province_code: { type: 'string', pattern: '^[0-9]{2}$', example: '84' },
      },
    },
    Subdistrict: {
      type: 'object',
      required: ['code', 'name_th', 'name_en', 'district_code', 'province_code', 'postal_codes'],
      properties: {
        code: { type: 'string', pattern: '^[0-9]{6}$', example: '840501' },
        name_th: { type: 'string', example: 'เกาะพะงัน' },
        name_en: { type: 'string', example: 'Ko Pha-ngan' },
        district_code: { type: 'string', pattern: '^[0-9]{4}$', example: '8405' },
        province_code: { type: 'string', pattern: '^[0-9]{2}$', example: '84' },
        postal_codes: {
          type: 'array',
          items: { type: 'string', pattern: '^[0-9]{5}$' },
          example: ['84280'],
        },
      },
    },
    EnrichedSubdistrict: {
      allOf: [
        ref('Subdistrict'),
        {
          type: 'object',
          required: ['district', 'province'],
          properties: {
            district: ref('District'),
            province: ref('Province'),
          },
        },
      ],
    },
    AbolishedArea: {
      type: 'object',
      required: [
        'code',
        'name_th',
        'name_en',
        'level',
        'parent_code',
        'abolished_on',
        'successors',
        'successors_basis',
        'successors_in_force',
        'successors_source',
      ],
      properties: {
        code: { type: 'string', pattern: '^[0-9]{2,6}$', example: '104701' },
        name_th: { type: 'string', example: 'บางนา' },
        name_en: { type: ['string', 'null'], example: 'Bang Na' },
        level: { type: 'string', enum: ['province', 'district', 'subdistrict'] },
        parent_code: { type: ['string', 'null'], example: '1047' },
        abolished_on: { type: 'string', format: 'date', example: '2022-04-22' },
        successors: { type: 'array', items: { type: 'string' }, example: ['104702', '104703'] },
        successors_basis: { type: ['string', 'null'], enum: ['notice', 'name', null] },
        successors_in_force: { type: ['string', 'null'], format: 'date', example: '2017-07-26' },
        successors_source: { type: ['string', 'null'], example: null },
      },
    },
    ProvinceDetail: {
      allOf: [
        ref('Province'),
        {
          type: 'object',
          required: ['district_count', 'subdistrict_count', 'postal_codes', 'districts_url'],
          properties: {
            district_count: { type: 'integer', minimum: 0, example: 19 },
            subdistrict_count: { type: 'integer', minimum: 0, example: 131 },
            postal_codes: {
              type: 'array',
              items: { type: 'string', pattern: '^[0-9]{5}$' },
              example: ['84000', '84100'],
            },
            districts_url: { type: 'string', example: '/api/v1/provinces/84/districts.json' },
          },
        },
      ],
    },
    DistrictDetail: {
      allOf: [
        ref('District'),
        {
          type: 'object',
          required: ['subdistrict_count', 'postal_codes', 'subdistricts_url'],
          properties: {
            subdistrict_count: { type: 'integer', minimum: 0, example: 3 },
            postal_codes: {
              type: 'array',
              items: { type: 'string', pattern: '^[0-9]{5}$' },
              example: ['84280', '84360'],
            },
            subdistricts_url: {
              type: 'string',
              example: '/api/v1/districts/8405/subdistricts.json',
            },
          },
        },
      ],
    },
    MetaResponse: {
      type: 'object',
      required: [
        'api_version',
        'data_version',
        'created',
        'license',
        'license_url',
        'openapi',
        'counts',
        'endpoints',
      ],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        created: { type: 'string', example: '2026-01-01' },
        license: { type: 'string', example: licenseName },
        license_url: { type: 'string', example: licenseUrl },
        openapi: { type: 'string', example: '/api/v1/openapi.json' },
        counts: {
          type: 'object',
          required: ['provinces', 'districts', 'subdistricts', 'postal_codes', 'abolished'],
          properties: {
            provinces: { type: 'integer', example: 77 },
            districts: { type: 'integer', example: 928 },
            subdistricts: { type: 'integer', example: 7436 },
            postal_codes: { type: 'integer', example: 976 },
            abolished: { type: 'integer', example: 1583 },
          },
        },
        endpoints: {
          type: 'object',
          required: [
            'provinces',
            'province',
            'districts',
            'district',
            'subdistricts',
            'postal_code',
            'abolished',
          ],
          properties: {
            provinces: { type: 'string' },
            province: { type: 'string' },
            districts: { type: 'string' },
            district: { type: 'string' },
            subdistricts: { type: 'string' },
            postal_code: { type: 'string' },
            abolished: { type: 'string' },
          },
        },
      },
    },
    ProvincesResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        data: { type: 'array', items: ref('Province') },
      },
    },
    ProvinceDetailResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        data: ref('ProvinceDetail'),
      },
    },
    ProvinceDistrictsResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'province', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        province: ref('Province'),
        data: { type: 'array', items: ref('District') },
      },
    },
    DistrictDetailResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'province', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        province: ref('Province'),
        data: ref('DistrictDetail'),
      },
    },
    DistrictSubdistrictsResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'province', 'district', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        province: ref('Province'),
        district: ref('District'),
        data: { type: 'array', items: ref('Subdistrict') },
      },
    },
    PostalCodeResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'postal_code', 'provinces', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        postal_code: { type: 'string', pattern: '^[0-9]{5}$', example: '10200' },
        provinces: { type: 'array', items: ref('Province') },
        data: { type: 'array', items: ref('EnrichedSubdistrict') },
      },
    },
    AbolishedResponse: {
      type: 'object',
      required: ['api_version', 'data_version', 'data'],
      properties: {
        api_version: { type: 'string', example: '1' },
        data_version: { type: 'string', example: dataVersion },
        data: { type: 'array', items: ref('AbolishedArea') },
      },
    },
  };

  return {
    openapi: '3.1.0',
    info: {
      title: 'GeoThai Static HTTP API',
      version: dataVersion,
      summary:
        'Read-only static JSON API for official Thai administrative divisions, postal codes and abolished areas.',
      description:
        'Official DOPA codes for Thailand provinces, districts, subdistricts, postal codes and abolished areas. Read-only static JSON, zero authentication, CORS `*`.',
      license: { name: licenseName, url: licenseUrl },
    },
    servers: [{ url: siteUrl.replace(/\/$/, ''), description: 'GeoThai static edge' }],
    paths: {
      '/api/v1/meta.json': {
        get: {
          operationId: 'getMeta',
          summary: 'API metadata and counts',
          responses: { 200: okResponse('MetaResponse') },
        },
      },
      '/api/v1/provinces.json': {
        get: {
          operationId: 'getProvinces',
          summary: 'All provinces',
          responses: { 200: okResponse('ProvincesResponse') },
        },
      },
      '/api/v1/provinces/{code}.json': {
        get: {
          operationId: 'getProvince',
          summary: 'One province with counts and postal codes',
          parameters: [codeParameter('^[0-9]{2}$', '84')],
          responses: {
            200: okResponse('ProvinceDetailResponse'),
            404: notFoundResponse,
          },
        },
      },
      '/api/v1/provinces/{code}/districts.json': {
        get: {
          operationId: 'getProvinceDistricts',
          summary: 'Districts of a province',
          parameters: [codeParameter('^[0-9]{2}$', '84')],
          responses: {
            200: okResponse('ProvinceDistrictsResponse'),
            404: notFoundResponse,
          },
        },
      },
      '/api/v1/districts/{code}.json': {
        get: {
          operationId: 'getDistrict',
          summary: 'One district with counts and postal codes',
          parameters: [codeParameter('^[0-9]{4}$', '8405')],
          responses: {
            200: okResponse('DistrictDetailResponse'),
            404: notFoundResponse,
          },
        },
      },
      '/api/v1/districts/{code}/subdistricts.json': {
        get: {
          operationId: 'getDistrictSubdistricts',
          summary: 'Subdistricts of a district',
          parameters: [codeParameter('^[0-9]{4}$', '8405')],
          responses: {
            200: okResponse('DistrictSubdistrictsResponse'),
            404: notFoundResponse,
          },
        },
      },
      '/api/v1/postal-codes/{code}.json': {
        get: {
          operationId: 'getPostalCode',
          summary: 'Subdistricts sharing one postal code',
          parameters: [codeParameter('^[0-9]{5}$', '10200', '5-digit Thai postal code')],
          responses: {
            200: okResponse('PostalCodeResponse'),
            404: notFoundResponse,
          },
        },
      },
      '/api/v1/abolished.json': {
        get: {
          operationId: 'getAbolished',
          summary: 'Abolished areas and their successors',
          responses: { 200: okResponse('AbolishedResponse') },
        },
      },
    },
    components: { schemas },
  };
}
