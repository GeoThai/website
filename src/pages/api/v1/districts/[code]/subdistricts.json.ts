import type { APIRoute, GetStaticPaths } from 'astro';

import { type District, loadData, type Province } from '@/lib/data';
import { buildDistrictSubdistrictsPayload, jsonResponse } from '@/utils/api';

type Props = { province: Province; district: District };

export const getStaticPaths: GetStaticPaths = async () => {
  const { districts, provinceBy } = await loadData();

  return districts.map((district) => {
    const province = provinceBy.get(district.province_code);
    if (!province) throw new Error(`district ${district.code}: province missing`);

    return {
      params: { code: district.code },
      props: { province, district },
    };
  });
};

export const GET: APIRoute = async ({ props }) => {
  const { province, district } = props as Props;
  const { datapackage, subdistricts } = await loadData();

  return jsonResponse(
    buildDistrictSubdistrictsPayload({
      dataVersion: datapackage.version,
      province,
      district,
      subdistricts,
    }),
  );
};
