import { expect, test } from 'bun:test';

import { HUB_META, postalDescription, postalTitle } from './meta';

const bangkok = { name_th: 'กรุงเทพมหานคร', name_en: 'Bangkok' };
const nonthaburi = { name_th: 'นนทบุรี', name_en: 'Nonthaburi' };

test('hub titles and descriptions fit metadata limits', () => {
  for (const { title, description } of Object.values(HUB_META)) {
    expect(title.length).toBeLessThanOrEqual(65);
    expect(description.length).toBeLessThanOrEqual(155);
  }
});

test('downloads metadata covers Thai and English download terms', () => {
  const combined = `${HUB_META.downloads.title} ${HUB_META.downloads.description}`;
  expect(combined).toContain('CSV');
  expect(combined).toContain('Excel');
  expect(combined).toContain('XLSX');
  expect(combined).toContain('SQLite');
  expect(combined).toContain('Shapefile');
  expect(combined).toContain('GeoJSON');
  expect(combined).toContain('จังหวัด');
});

test('match metadata covers Thai and English DOPA CSV matching terms', () => {
  const combined = `${HUB_META.match.title} ${HUB_META.match.description}`;
  expect(combined).toContain('DOPA');
  expect(combined).toContain('CSV');
  expect(combined).toContain('ตำบล');
  expect(combined).toContain('จังหวัด');
});

test('api metadata covers Thai and English static HTTP API terms', () => {
  const combined = `${HUB_META.api.title} ${HUB_META.api.description}`;
  expect(combined).toContain('API');
  expect(combined).toContain('JSON');
  expect(combined).toContain('OpenAPI');
  expect(combined).toContain('จังหวัด');
  expect(combined).toContain('รหัสไปรษณีย์');
});

test('postal titles list Thai provinces', () => {
  expect(postalTitle('10200', [bangkok])).toBe(
    'รหัสไปรษณีย์ 10200 กรุงเทพมหานคร · Postal Code · GeoThai',
  );
  expect(postalTitle('11130', [bangkok, nonthaburi])).toBe(
    'รหัสไปรษณีย์ 11130 กรุงเทพมหานคร, นนทบุรี · Postal Code · GeoThai',
  );
  expect(postalTitle('11130', [bangkok, nonthaburi, { name_th: 'พระนครศรีอยุธยา' }])).toBe(
    'รหัสไปรษณีย์ 11130 กรุงเทพมหานคร และอีก 2 จังหวัด · Postal Code · GeoThai',
  );
});

test('postal descriptions list one or three subdistricts', () => {
  expect(postalDescription('10200', [bangkok], [{ name_th: 'พระบรมมหาราชวัง' }])).toBe(
    'รหัสไปรษณีย์ 10200 ครอบคลุม 1 ตำบล/แขวงในกรุงเทพมหานคร (Bangkok): พระบรมมหาราชวัง',
  );
  expect(
    postalDescription(
      '10200',
      [bangkok],
      [{ name_th: 'พระบรมมหาราชวัง' }, { name_th: 'วังบูรพาภิรมย์' }, { name_th: 'วัดราชบพิธ' }],
    ),
  ).toBe(
    'รหัสไปรษณีย์ 10200 ครอบคลุม 3 ตำบล/แขวงในกรุงเทพมหานคร (Bangkok): พระบรมมหาราชวัง, วังบูรพาภิรมย์, วัดราชบพิธ',
  );
});

test('postal descriptions fit as many whole names as possible with an omission count', () => {
  const rows = Array.from({ length: 12 }, () => ({ name_th: 'พระบรมมหาราชวัง' }));
  const description = postalDescription('10200', [bangkok], rows);

  expect(description.length).toBeLessThanOrEqual(155);
  expect(description).toBe(
    'รหัสไปรษณีย์ 10200 ครอบคลุม 12 ตำบล/แขวงในกรุงเทพมหานคร (Bangkok): พระบรมมหาราชวัง, พระบรมมหาราชวัง, พระบรมมหาราชวัง, พระบรมมหาราชวัง และอีก 8 แห่ง',
  );
});

test('postal descriptions use only Thai province names for shared codes', () => {
  expect(postalDescription('11130', [bangkok, nonthaburi], [{ name_th: 'บางกรวย' }])).toBe(
    'รหัสไปรษณีย์ 11130 ครอบคลุม 1 ตำบล/แขวงในกรุงเทพมหานคร, นนทบุรี: บางกรวย',
  );
});

test('postal descriptions stay within the limit when the province label is too long', () => {
  const provinces = Array.from({ length: 12 }, () => nonthaburi);
  const description = postalDescription('11130', provinces, [{ name_th: 'บางกรวย' }]);

  expect(description.length).toBeLessThanOrEqual(155);
  expect(description).toContain('บางกรวย');
});

test('Address Kit metadata describes the Thai form and autocomplete', () => {
  expect(HUB_META.addressKit.title).toContain('Address Kit');
  expect(HUB_META.addressKit.description).toContain('จังหวัด อำเภอ ตำบล รหัสไปรษณีย์');
  expect(HUB_META.addressKit.description).toContain('React');
});
