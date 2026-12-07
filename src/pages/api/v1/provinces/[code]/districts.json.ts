import type { APIRoute, GetStaticPaths } from 'astro';

import { loadData, type Province } from '@/lib/data';
import { buildProvinceDistrictsPayload, jsonResponse } from '@/utils/api';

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
  const { datapackage, districts } = await loadData();

  return jsonResponse(
    buildProvinceDistrictsPayload({
      dataVersion: datapackage.version,
      province,
      districts,
    }),
  );
};
