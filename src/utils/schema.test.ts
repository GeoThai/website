import { expect, test } from 'bun:test';

import {
  administrativeArea,
  breadcrumbs,
  dataCatalog,
  dataset,
  graph,
  softwareSourceCode,
  techArticle,
  webApi,
  webApplication,
} from './schema';

const page = new URL('https://geothai.fasu.dev/84-surat-thani/8405-ko-pha-ngan/');

test('breadcrumbs number the steps and link the last one to the page', () => {
  const list = breadcrumbs(
    [
      { label: 'Home', href: '/' },
      { label: 'Surat Thani', href: '/84-surat-thani/' },
      { label: 'Ko Pha-ngan' },
    ],
    page,
  );
  expect(list.itemListElement.map((i) => [i.position, i.item])).toEqual([
    [1, 'https://geothai.fasu.dev/'],
    [2, 'https://geothai.fasu.dev/84-surat-thani/'],
    [3, page.href],
  ]);
});

test('administrativeArea sits in its parent, or in Thailand at the top', () => {
  const area = { code: '8405', name_th: 'เกาะพะงัน', name_en: 'Ko Pha-ngan' };
  const parent = new URL('/84-surat-thani/', page);
  expect(administrativeArea(area, page, { parent }).containedInPlace).toEqual({
    '@id': parent.href,
  });
  expect(administrativeArea(area, page).containedInPlace).toEqual({
    '@type': 'Country',
    name: 'Thailand',
  });
  expect(administrativeArea(area, page)).not.toHaveProperty('address');
  expect(administrativeArea(area, page, { postal: ['84280'] }).address).toEqual([
    { '@type': 'PostalAddress', postalCode: '84280', addressCountry: 'TH' },
  ]);
});

test('graph adds the context once', () => {
  expect(graph({ '@type': 'Thing' })).toEqual({
    '@context': 'https://schema.org',
    '@graph': [{ '@type': 'Thing' }],
  });
});

test('dataset supports optional alternateName, custom keywords, and hasPart', () => {
  const base = {
    name: 'GeoThai',
    description: 'Thailand administrative divisions',
    url: 'https://geothai.fasu.dev/',
    version: '2026-01-01',
    created: '2026-01-01',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    repo: 'https://github.com/GeoThai/data',
    org: 'https://github.com/GeoThai',
    downloads: [{ format: 'application/zip', url: 'https://example.com/data.zip' }],
    sources: ['https://example.com/source'],
  };

  const minimal = dataset(base);
  expect(minimal).not.toHaveProperty('alternateName');
  expect(minimal).not.toHaveProperty('hasPart');
  expect(minimal.keywords).toEqual([
    'Thailand',
    'provinces',
    'districts',
    'subdistricts',
    'postal codes',
    'open data',
  ]);

  const part = dataset({
    ...base,
    name: 'GeoThai/boundaries',
    license: 'https://creativecommons.org/licenses/by/3.0/igo/',
  });

  const enriched = dataset({
    ...base,
    alternateName: 'ข้อมูลจังหวัด ประเทศไทย',
    keywords: ['Thailand', 'จังหวัด'],
    hasPart: [part],
  });
  expect(enriched.alternateName).toBe('ข้อมูลจังหวัด ประเทศไทย');
  expect(enriched.keywords).toEqual(['Thailand', 'จังหวัด']);
  expect(enriched.hasPart).toEqual([part]);
});

test('webApplication returns a free browser-based UtilitiesApplication', () => {
  const app = webApplication({
    name: 'GeoThai Map',
    alternateName: 'ทำแผนที่จังหวัดไทย',
    description: 'Draw a choropleth map from a table.',
    url: 'https://geothai.fasu.dev/map/',
  });

  expect(app).toEqual({
    '@type': 'WebApplication',
    name: 'GeoThai Map',
    alternateName: 'ทำแผนที่จังหวัดไทย',
    description: 'Draw a choropleth map from a table.',
    url: 'https://geothai.fasu.dev/map/',
    applicationCategory: 'UtilitiesApplication',
    operatingSystem: 'Any',
    browserRequirements: 'Requires JavaScript',
    isAccessibleForFree: true,
    inLanguage: ['en', 'th'],
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  });

  expect(
    webApplication({
      name: 'GeoThai Map',
      description: 'Draw a choropleth map from a table.',
      url: 'https://geothai.fasu.dev/map/',
    }),
  ).not.toHaveProperty('alternateName');
});

test('techArticle returns a bilingual TechArticle with organization author', () => {
  const article = techArticle({
    headline: 'GeoThai Docs',
    alternativeHeadline: 'คู่มือชุดข้อมูล GeoThai',
    description: 'Documentation for GeoThai.',
    url: 'https://geothai.fasu.dev/docs/',
    dateModified: '2026-01-01',
    org: 'https://github.com/GeoThai',
  });

  expect(article).toEqual({
    '@type': 'TechArticle',
    headline: 'GeoThai Docs',
    alternativeHeadline: 'คู่มือชุดข้อมูล GeoThai',
    description: 'Documentation for GeoThai.',
    url: 'https://geothai.fasu.dev/docs/',
    mainEntityOfPage: 'https://geothai.fasu.dev/docs/',
    inLanguage: ['en', 'th'],
    dateModified: '2026-01-01',
    author: { '@type': 'Organization', name: 'GeoThai', url: 'https://github.com/GeoThai' },
  });

  expect(
    techArticle({
      headline: 'GeoThai Docs',
      description: 'Documentation for GeoThai.',
      url: 'https://geothai.fasu.dev/docs/',
      dateModified: '2026-01-01',
      org: 'https://github.com/GeoThai',
    }),
  ).not.toHaveProperty('alternativeHeadline');
});

test('dataset adds optional download name and contentSize', () => {
  const base = {
    name: 'GeoThai',
    description: 'Thailand administrative divisions',
    url: 'https://geothai.fasu.dev/',
    version: '2026-01-01',
    created: '2026-01-01',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    repo: 'https://github.com/GeoThai/data',
    org: 'https://github.com/GeoThai',
    sources: ['https://example.com/source'],
  };

  const enriched = dataset({
    ...base,
    downloads: [
      {
        format: 'text/csv',
        url: 'https://example.com/provinces.csv',
        name: 'provinces.csv',
        contentSize: '2912',
      },
      { format: 'application/zip', url: 'https://example.com/data.zip' },
    ],
  });

  expect(enriched.distribution).toEqual([
    {
      '@type': 'DataDownload',
      encodingFormat: 'text/csv',
      contentUrl: 'https://example.com/provinces.csv',
      name: 'provinces.csv',
      contentSize: '2912',
    },
    {
      '@type': 'DataDownload',
      encodingFormat: 'application/zip',
      contentUrl: 'https://example.com/data.zip',
    },
  ]);
});

test('dataCatalog gathers datasets with optional alternateName', () => {
  const entry = dataset({
    name: 'GeoThai',
    description: 'Thailand administrative divisions',
    url: 'https://geothai.fasu.dev/',
    version: '2026-01-01',
    created: '2026-01-01',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    repo: 'https://github.com/GeoThai/data',
    org: 'https://github.com/GeoThai',
    downloads: [],
    sources: [],
  });

  const minimal = dataCatalog({
    name: 'GeoThai Data Catalog',
    description: 'Thailand administrative divisions as open data.',
    url: 'https://geothai.fasu.dev/data/',
    org: 'https://github.com/GeoThai',
    datasets: [entry],
  });

  expect(minimal).toEqual({
    '@type': 'DataCatalog',
    name: 'GeoThai Data Catalog',
    description: 'Thailand administrative divisions as open data.',
    url: 'https://geothai.fasu.dev/data/',
    inLanguage: ['en', 'th'],
    creator: { '@type': 'Organization', name: 'GeoThai', url: 'https://github.com/GeoThai' },
    dataset: [entry],
  });
  expect(minimal).not.toHaveProperty('alternateName');

  const enriched = dataCatalog({
    name: 'GeoThai Data Catalog',
    alternateName: 'แคตตาล็อกข้อมูล GeoThai',
    description: 'Thailand administrative divisions as open data.',
    url: 'https://geothai.fasu.dev/data/',
    org: 'https://github.com/GeoThai',
    datasets: [entry],
  });
  expect(enriched.alternateName).toBe('แคตตาล็อกข้อมูล GeoThai');
});

test('softwareSourceCode returns a SoftwareSourceCode entry', () => {
  const pkg = softwareSourceCode({
    name: '@geothai/core',
    description: 'Thailand administrative divisions for JavaScript and TypeScript.',
    codeRepository: 'https://github.com/GeoThai/npm-packages',
    programmingLanguage: ['TypeScript', 'JavaScript'],
    url: 'https://www.npmjs.com/package/@geothai/core',
    license: [
      'https://opensource.org/licenses/MIT',
      'https://creativecommons.org/licenses/by/4.0/',
    ],
  });

  expect(pkg).toEqual({
    '@type': 'SoftwareSourceCode',
    name: '@geothai/core',
    description: 'Thailand administrative divisions for JavaScript and TypeScript.',
    codeRepository: 'https://github.com/GeoThai/npm-packages',
    programmingLanguage: ['TypeScript', 'JavaScript'],
    url: 'https://www.npmjs.com/package/@geothai/core',
    license: [
      'https://opensource.org/licenses/MIT',
      'https://creativecommons.org/licenses/by/4.0/',
    ],
  });
});

test('webApi returns a free bilingual WebAPI with optional alternateName', () => {
  const base = {
    name: 'GeoThai Static HTTP API (v1)',
    description: 'Static JSON API for Thailand administrative divisions.',
    url: 'https://geothai.fasu.dev/api/v1/meta.json',
    documentation: 'https://geothai.fasu.dev/api/',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    org: 'https://github.com/GeoThai',
  };

  const minimal = webApi(base);
  expect(minimal).toEqual({
    '@type': 'WebAPI',
    name: 'GeoThai Static HTTP API (v1)',
    description: 'Static JSON API for Thailand administrative divisions.',
    url: 'https://geothai.fasu.dev/api/v1/meta.json',
    documentation: 'https://geothai.fasu.dev/api/',
    license: 'https://creativecommons.org/licenses/by/4.0/',
    isAccessibleForFree: true,
    inLanguage: ['en', 'th'],
    provider: { '@type': 'Organization', name: 'GeoThai', url: 'https://github.com/GeoThai' },
    offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
  });
  expect(minimal).not.toHaveProperty('alternateName');

  const enriched = webApi({
    ...base,
    alternateName: 'API ข้อมูลจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ประเทศไทย (GeoThai)',
  });
  expect(enriched.alternateName).toBe('API ข้อมูลจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ประเทศไทย (GeoThai)');
});

test('Address Kit publishes software, playground and breadcrumb JSON-LD', async () => {
  const { addressKitLd } = await import('@/lib/data');
  const url = new URL('/address-kit/', page);
  const entries = addressKitLd(url)['@graph'];
  expect(entries.map((entry) => entry['@type'])).toEqual([
    'SoftwareSourceCode',
    'WebApplication',
    'BreadcrumbList',
  ]);
  expect(entries[0]).toMatchObject({
    name: '@geothai/address-kit',
    codeRepository: 'https://github.com/GeoThai/npm-packages',
    license: [
      'https://opensource.org/licenses/MIT',
      'https://creativecommons.org/licenses/by/4.0/',
    ],
  });
  expect(entries[1]).toMatchObject({ url: url.href });
  expect(entries[2]).toMatchObject({
    itemListElement: [{ name: 'Home' }, { name: 'Address Kit', item: url.href }],
  });
});
