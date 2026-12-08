export const HUB_META = {
  home: {
    title: 'GeoThai: Thailand Provinces & ข้อมูลจังหวัด อำเภอ ตำบล ไทย',
    description:
      'ข้อมูลจังหวัด อำเภอ ตำบล และรหัสไปรษณีย์ประเทศไทย 77 จังหวัด 7,436 ตำบล อ้างอิงรหัสกรมการปกครอง (DOPA) พร้อม JSON, CSV สำหรับ Excel และแผนที่',
  },
  provinces: {
    title: 'รายชื่อ 77 จังหวัดในประเทศไทย · Thailand Provinces · GeoThai',
    description:
      'รายชื่อ 77 จังหวัดในประเทศไทยพร้อมรหัสกรมการปกครอง 2 หลัก ชื่อไทย-อังกฤษ จำนวนอำเภอ ตำบล และรหัสไปรษณีย์ ตรวจสอบจากแหล่งทางการ (GeoThai)',
  },
  postalCodes: {
    title: 'รหัสไปรษณีย์ไทย 976 รหัส · Thailand Postal Codes · GeoThai',
    description:
      'ค้นหารหัสไปรษณีย์ไทยครบทั้ง 976 รหัส พร้อมรายชื่อตำบล แขวง อำเภอ เขต และจังหวัดที่ครอบคลุม ตรวจสอบจากไปรษณีย์ไทยและกรมการปกครอง',
  },
  changelog: {
    title: 'Changelog: ประวัติอัปเดตข้อมูลจังหวัด ตำบล ไทย · GeoThai',
    description:
      'ประวัติการอัปเดตชุดข้อมูลจังหวัด อำเภอ ตำบล รหัสไปรษณีย์ และพื้นที่ยุบเลิกของไทย (GeoThai/data) เรียงจากรุ่นล่าสุดพร้อมเหตุผล',
  },
  docs: {
    title: 'Docs: JSON, CSV, @geothai/core & รหัส DOPA · GeoThai',
    description:
      'คู่มือชุดข้อมูลจังหวัด อำเภอ ตำบล รหัสไปรษณีย์ไทย (DOPA) ดาวน์โหลด JSON/CSV เปิดใน Excel, แพ็กเกจ @geothai/core, Python geothai และขอบเขต GeoJSON',
  },
  map: {
    title: 'Thailand Choropleth Map & ทำแผนที่จังหวัดจากตาราง · GeoThai',
    description:
      'วางตารางชื่อจังหวัดหรืออำเภอไทยเพื่อสร้างแผนที่สี (Choropleth) และส่งออก CSV พร้อมรหัส DOPA, SVG หรือใช้กับ Datawrapper ทำงานในเบราว์เซอร์ทั้งหมด',
  },
  match: {
    title: 'Match: เติมรหัสตำบล อำเภอ จังหวัด (DOPA) จาก CSV · GeoThai',
    description:
      'อัปโหลดหรือวาง CSV รายชื่อตำบล อำเภอ จังหวัด เพื่อเติมรหัสกรมการปกครอง (DOPA) 6 หลัก ตรวจพื้นที่ยุบเลิก และส่งออก CSV สำหรับ Excel ในเบราว์เซอร์',
  },
  downloads: {
    title: 'Downloads: ข้อมูลจังหวัด ตำบล CSV, Excel, SQLite, GIS · GeoThai',
    description:
      'ดาวน์โหลดข้อมูลจังหวัด อำเภอ ตำบล รหัสไปรษณีย์ไทย CSV (UTF-8 BOM), Excel (XLSX), SQLite และขอบเขตแผนที่ GeoJSON, TopoJSON, Shapefile รหัส DOPA ครบถ้วน',
  },
  addressKit: {
    title: 'Address Kit · ฟอร์มที่อยู่ไทย · Thai Address Autocomplete',
    description:
      'Dropdown จังหวัด อำเภอ ตำบล รหัสไปรษณีย์ไทย พร้อม autocomplete และ postal-first autofill สำหรับ Vanilla JS, Custom Elements และ React 19',
  },
  api: {
    title: 'API: ข้อมูลจังหวัด ตำบล รหัสไปรษณีย์ JSON API ฟรี · GeoThai',
    description:
      'Static JSON API v1 ข้อมูล 77 จังหวัด 928 อำเภอ 7,436 ตำบล และรหัสไปรษณีย์ไทย รหัส DOPA พร้อม OpenAPI 3.1 และ CORS ใช้ฟรีไม่ต้องใช้ API key',
  },
};

const DESCRIPTION_LIMIT = 155;

export function postalTitle(code: string, provinces: { name_th: string }[]): string {
  const prefix = `รหัสไปรษณีย์ ${code}`;
  const suffix = ' · Postal Code · GeoThai';
  const [first] = provinces;

  if (!first) return prefix + suffix;

  const title = `${prefix} ${provinces.map((p) => p.name_th).join(', ')}${suffix}`;
  if (provinces.length === 1 || title.length <= 70) return title;

  return `${prefix} ${first.name_th} และอีก ${provinces.length - 1} จังหวัด${suffix}`;
}

export function postalDescription(
  code: string,
  provinces: { name_th: string; name_en: string }[],
  subdistricts: { name_th: string }[],
): string {
  const summary = `รหัสไปรษณีย์ ${code} ครอบคลุม ${subdistricts.length} ตำบล/แขวง`;
  const [first] = provinces;
  let provinceLabel = provinces.map((p) => p.name_th).join(', ');

  if (first && provinces.length === 1) {
    provinceLabel = `${first.name_th} (${first.name_en})`;
  }

  const omitted = (count: number) => ` และอีก ${count} แห่ง`;
  const names = subdistricts.map((s) => s.name_th);
  let prefix = provinceLabel ? `${summary}ใน${provinceLabel}` : summary;

  if (first && prefix.length + omitted(names.length).length > DESCRIPTION_LIMIT) {
    prefix =
      provinces.length === 1
        ? `${summary}ใน${first.name_th}`
        : `${summary}ใน${first.name_th} และอีก ${provinces.length - 1} จังหวัด`;
  }

  if (prefix.length + omitted(names.length).length > DESCRIPTION_LIMIT) {
    prefix = summary;
  }

  if (!names.length) return prefix.slice(0, DESCRIPTION_LIMIT);

  const full = `${prefix}: ${names.join(', ')}`;
  if (full.length <= DESCRIPTION_LIMIT) return full;

  let description = prefix;
  let listed = `${prefix}:`;

  for (const [index, name] of names.entries()) {
    listed += index === 0 ? ` ${name}` : `, ${name}`;
    const candidate = listed + omitted(names.length - index - 1);
    if (candidate.length > DESCRIPTION_LIMIT) break;

    description = candidate;
  }

  return description.slice(0, DESCRIPTION_LIMIT);
}
