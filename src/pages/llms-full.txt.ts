import type { APIRoute } from 'astro';

import {
  CDN_URL,
  DATA_VERSION,
  downloadUrl,
  loadData,
  ORG_URL,
  REPO_URL,
  releaseUrl,
  SITE_URL,
} from '@/lib/data';
import { type LlmsContext, renderLlmsFull } from '@/utils/llms';

export const GET: APIRoute = async () => {
  const { datapackage, byPostal } = await loadData();
  const ctx: LlmsContext = {
    siteUrl: SITE_URL,
    dataVersion: DATA_VERSION,
    cdnUrl: CDN_URL,
    repoUrl: REPO_URL,
    orgUrl: ORG_URL,
    jsonZipUrl: downloadUrl('json'),
    csvZipUrl: downloadUrl('csv'),
    xlsxUrl: downloadUrl('xlsx'),
    sqliteUrl: downloadUrl('sqlite'),
    shapefileZipUrl: `${ORG_URL}/boundaries/releases/latest/download/boundaries-shapefile.zip`,
    releaseUrl: releaseUrl(),
    postalCodeCount: byPostal.size,
    datapackage,
  };

  return new Response(renderLlmsFull(ctx), {
    headers: { 'Content-Type': 'text/plain; charset=utf-8' },
  });
};
