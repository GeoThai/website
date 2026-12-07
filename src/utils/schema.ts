/** schema.org JSON-LD for search engines. Every URL here is absolute. */

type Thing = Record<string, unknown>;

export const graph = (...things: Thing[]) => ({
  '@context': 'https://schema.org',
  '@graph': things,
});

/** The breadcrumb trail as a BreadcrumbList. The last step without a link is the page itself. */
export const breadcrumbs = (trail: { label: string; href?: string }[], page: URL) => ({
  '@type': 'BreadcrumbList',
  itemListElement: trail.map((step, i) => ({
    '@type': 'ListItem',
    position: i + 1,
    name: step.label,
    item: new URL(step.href ?? page.pathname, page).href,
  })),
});

type Area = { code: string; name_th: string; name_en: string };

/** A province, district or subdistrict, inside its parent page or inside Thailand. */
export const administrativeArea = (
  area: Area,
  page: URL,
  { parent, postal = [] }: { parent?: URL; postal?: string[] } = {},
) => ({
  '@type': 'AdministrativeArea',
  '@id': page.href,
  url: page.href,
  name: area.name_th,
  alternateName: area.name_en,
  identifier: area.code,
  containedInPlace: parent ? { '@id': parent.href } : { '@type': 'Country', name: 'Thailand' },
  ...(postal.length && {
    address: postal.map((postalCode) => ({
      '@type': 'PostalAddress',
      postalCode,
      addressCountry: 'TH',
    })),
  }),
});

type DatasetInfo = {
  name: string;
  alternateName?: string;
  description: string;
  url: string;
  version: string;
  created: string;
  license: string;
  repo: string;
  org: string;
  keywords?: string[];
  downloads: { format: string; url: string; name?: string; contentSize?: string }[];
  sources: string[];
  hasPart?: Thing[];
};

const DEFAULT_KEYWORDS = [
  'Thailand',
  'provinces',
  'districts',
  'subdistricts',
  'postal codes',
  'open data',
];

/** The GeoThai data as a Dataset, so Google Dataset Search can list it. */
export const dataset = (d: DatasetInfo) => ({
  '@type': 'Dataset',
  name: d.name,
  ...(d.alternateName && { alternateName: d.alternateName }),
  description: d.description,
  url: d.url,
  sameAs: d.repo,
  version: d.version,
  datePublished: d.created,
  license: d.license,
  isAccessibleForFree: true,
  inLanguage: ['th', 'en'],
  keywords: d.keywords ?? DEFAULT_KEYWORDS,
  creator: { '@type': 'Organization', name: 'GeoThai', url: d.org },
  spatialCoverage: { '@type': 'Place', name: 'Thailand' },
  isBasedOn: d.sources,
  distribution: d.downloads.map((x) => ({
    '@type': 'DataDownload',
    encodingFormat: x.format,
    contentUrl: x.url,
    ...(x.name && { name: x.name }),
    ...(x.contentSize && { contentSize: x.contentSize }),
  })),
  ...(d.hasPart?.length && { hasPart: d.hasPart }),
});

type DataCatalogInfo = {
  name: string;
  alternateName?: string;
  description: string;
  url: string;
  org: string;
  datasets: Thing[];
};

/** Every GeoThai dataset in one DataCatalog, so search engines see the collection. */
export const dataCatalog = (d: DataCatalogInfo) => ({
  '@type': 'DataCatalog',
  name: d.name,
  ...(d.alternateName && { alternateName: d.alternateName }),
  description: d.description,
  url: d.url,
  inLanguage: ['en', 'th'],
  creator: { '@type': 'Organization', name: 'GeoThai', url: d.org },
  dataset: d.datasets,
});

type WebApplicationInfo = {
  name: string;
  alternateName?: string;
  description: string;
  url: string;
};

export const webApplication = (d: WebApplicationInfo) => ({
  '@type': 'WebApplication',
  name: d.name,
  ...(d.alternateName && { alternateName: d.alternateName }),
  description: d.description,
  url: d.url,
  applicationCategory: 'UtilitiesApplication',
  operatingSystem: 'Any',
  browserRequirements: 'Requires JavaScript',
  isAccessibleForFree: true,
  inLanguage: ['en', 'th'],
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
});

type TechArticleInfo = {
  headline: string;
  alternativeHeadline?: string;
  description: string;
  url: string;
  dateModified: string;
  org: string;
};

export const techArticle = (d: TechArticleInfo) => ({
  '@type': 'TechArticle',
  headline: d.headline,
  ...(d.alternativeHeadline && { alternativeHeadline: d.alternativeHeadline }),
  description: d.description,
  url: d.url,
  mainEntityOfPage: d.url,
  inLanguage: ['en', 'th'],
  dateModified: d.dateModified,
  author: { '@type': 'Organization', name: 'GeoThai', url: d.org },
});

type SoftwareSourceCodeInfo = {
  name: string;
  description: string;
  codeRepository: string;
  programmingLanguage: string | string[];
  url: string;
  license: string | string[];
};

export const softwareSourceCode = (d: SoftwareSourceCodeInfo) => ({
  '@type': 'SoftwareSourceCode',
  name: d.name,
  description: d.description,
  codeRepository: d.codeRepository,
  programmingLanguage: d.programmingLanguage,
  url: d.url,
  license: d.license,
});

type WebApiInfo = {
  name: string;
  alternateName?: string;
  description: string;
  url: string;
  documentation: string;
  license: string;
  org: string;
};

export const webApi = (d: WebApiInfo) => ({
  '@type': 'WebAPI',
  name: d.name,
  ...(d.alternateName && { alternateName: d.alternateName }),
  description: d.description,
  url: d.url,
  documentation: d.documentation,
  license: d.license,
  isAccessibleForFree: true,
  inLanguage: ['en', 'th'],
  provider: { '@type': 'Organization', name: 'GeoThai', url: d.org },
  offers: { '@type': 'Offer', price: '0', priceCurrency: 'USD' },
});
