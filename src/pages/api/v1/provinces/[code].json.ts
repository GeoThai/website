import type { APIRoute, GetStaticPaths } from 'astro';

import { loadData, type Province } from '@/lib/data';
import { buildProvinceDetailPayload, jsonResponse } from '@/utils/api';

type Props = { province: Province };

export const getStaticPaths: GetStaticPaths = async () => {
  const { provinces } = await loadData();

  return provinces.map((province) => ({
    params: { code: province.code },
    props: { province },
  }));
};

export const GET: APIRoute = async ({ props }) => {
  const { province } = props as Props;
  const { datapackage, districts, subdistricts } = await loadData();

  return jsonResponse(
    buildProvinceDetailPayload({
      dataVersion: datapackage.version,
      province,
      districts,
      subdistricts,
    }),
  );
};
