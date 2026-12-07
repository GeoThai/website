import type { APIRoute } from 'astro';

import { loadData } from '@/lib/data';
import { buildProvincesPayload, jsonResponse } from '@/utils/api';

export const GET: APIRoute = async () => {
  const { datapackage, provinces } = await loadData();

  return jsonResponse(buildProvincesPayload(datapackage.version, provinces));
};
