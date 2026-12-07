import { expect, test } from 'bun:test';

import { applyResolution, buildExportTable, runBatchMatch, summarizeBatch } from '@/utils/batch';
import { guessColumns, parseCsv, serializeCsv } from '@/utils/csv';

import { coreMatcher } from './matcher';

const SAMPLE = [
  'รหัสอ้างอิง\tตำบล\tอำเภอ\tจังหวัด\tรหัสไปรษณีย์',
  'R01\tต.เกาะเต่า\tอ.เกาะพะงัน\tสุราษฎร์ธานี\t84360',
  'R02\tแขวงพระบรมมหาราชวัง\tเขตพระนคร\tกทม\t10200',
  'R03\tต.ตลาด\tอ.เมือง\tสุราษฎร์ธานี\t',
  'R04\tวังทอง\t\t\t',
  'R05\tแขวงบางนา\tเขตบางนา\tกทม\t10260',
  'R06\tบ้านตัวอย่าง\tเมือง\tเชียงใหม่\t',
].join('\n');

test('coreMatcher runs end-to-end on real Thai CSV rows including ambiguous and abolished areas', () => {
  const { headers, rows } = parseCsv(SAMPLE);
  const columns = guessColumns(headers);

  expect(columns).toEqual({ subdistrict: 1, district: 2, province: 3, postalCode: 4 });

  const matched = runBatchMatch(rows, columns, coreMatcher);

  expect(matched[0]?.status).toBe('matched');
  expect(matched[0]?.selected?.subdistrict.code).toBe('840503');
  expect(matched[1]?.status).toBe('matched');
  expect(matched[1]?.selected?.subdistrict.code).toBe('100101');
  expect(matched[2]?.status).toBe('matched');
  expect(matched[2]?.selected?.subdistrict.code).toBe('840101');

  expect(matched[3]?.status).toBe('ambiguous');
  expect(matched[3]?.candidates.length).toBeGreaterThan(1);

  expect(matched[4]?.status).toBe('abolished');
  expect(matched[4]?.candidates.map((c) => c.subdistrict.code)).toEqual(['104702', '104703']);

  expect(matched[5]?.status).toBe('unmatched');

  const initialSummary = summarizeBatch(matched);
  expect(initialSummary.matched).toBe(3);
  expect(initialSummary.ambiguous).toBe(1);
  expect(initialSummary.abolished).toBe(1);
  expect(initialSummary.unmatched).toBe(1);
  expect(initialSummary.needsReview).toBe(3);

  const afterPick = applyResolution(
    applyResolution(matched, 3, '650801', coreMatcher),
    4,
    '104702',
    coreMatcher,
  );
  const resolvedSummary = summarizeBatch(afterPick);

  expect(resolvedSummary.resolved).toBe(2);
  expect(resolvedSummary.needsReview).toBe(1);

  const exported = buildExportTable(headers, afterPick);
  const csv = serializeCsv(exported.headers, exported.rows);

  expect(csv.startsWith('\uFEFF')).toBe(true);
  expect(csv).toContain('R01,ต.เกาะเต่า');
  expect(csv).toContain('840503');
  expect(csv).toContain('650801');
  expect(csv).toContain('104702');
});
