import type { APIRoute } from 'astro';

import { loadData, SITE_URL } from '@/lib/data';
import { buildOpenApiSpec, jsonResponse } from '@/utils/api';

export const GET: APIRoute = async () => {
  const { datapackage } = await loadData();
  const license = datapackage.licenses[0];

  return jsonResponse(
    buildOpenApiSpec({
      siteUrl: SITE_URL,
      dataVersion: datapackage.version,
      licenseName: license?.name,
      licenseUrl: license?.path,
    }),
  );
};
