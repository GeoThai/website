import type { APIRoute, GetStaticPaths } from 'astro';

import { loadData, type Subdistrict } from '@/lib/data';
import { buildPostalCodePayload, jsonResponse } from '@/utils/api';

type Props = { postalCode: string; subdistricts: Subdistrict[] };

export const getStaticPaths: GetStaticPaths = async () => {
  const { byPostal } = await loadData();

  return [...byPostal.entries()].map(([postalCode, subdistricts]) => ({
    params: { code: postalCode },
    props: { postalCode, subdistricts },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { postalCode, subdistricts } = props as Props;
  const { datapackage, districtBy, provinceBy } = await loadData();

  return jsonResponse(
    buildPostalCodePayload({
      dataVersion: datapackage.version,
      postalCode,
      subdistricts,
      districtBy,
      provinceBy,
    }),
  );
};
