import type { APIRoute } from 'astro';

import { loadAbolished, loadData } from '@/lib/data';
import { buildAbolishedPayload, jsonResponse } from '@/utils/api';

export const GET: APIRoute = async () => {
  const [{ datapackage }, abolished] = await Promise.all([loadData(), loadAbolished()]);

  return jsonResponse(buildAbolishedPayload(datapackage.version, abolished));
};
