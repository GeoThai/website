import type { APIRoute } from 'astro';

import { loadData } from '@/lib/data';
import { buildMetaPayload, jsonResponse } from '@/utils/api';

export const GET: APIRoute = async () => {
  const { datapackage, byPostal } = await loadData();

  return jsonResponse(buildMetaPayload({ datapackage, postalCodeCount: byPostal.size }));
};
