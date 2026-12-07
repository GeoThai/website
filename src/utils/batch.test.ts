import { describe, expect, test } from 'bun:test';

import {
  applyResolution,
  type BatchAbolished,
  type BatchAddress,
  type BatchMatcher,
  type BatchSearchResult,
  buildExportTable,
  EXPORT_COLUMNS,
  runBatchMatch,
  summarizeBatch,
} from './batch';

const BANG_NA_NUEA: BatchAddress = {
  province: { code: '10', name_th: 'กรุงเทพมหานคร', name_en: 'Bangkok' },
  district: { code: '1047', province_code: '10', name_th: 'บางนา', name_en: 'Bang Na' },
  subdistrict: {
    code: '104702',
    district_code: '1047',
    province_code: '10',
    name_th: 'บางนาเหนือ',
    name_en: 'Bang Na Nuea',
    postal_codes: ['10260'],
  },
};

const BANG_NA_TAI: BatchAddress = {
  province: { code: '10', name_th: 'กรุงเทพมหานคร', name_en: 'Bangkok' },
  district: { code: '1047', province_code: '10', name_th: 'บางนา', name_en: 'Bang Na' },
  subdistrict: {
    code: '104703',
    district_code: '1047',
    province_code: '10',
    name_th: 'บางนาใต้',
    name_en: 'Bang Na Tai',
    postal_codes: ['10260'],
  },
};

const SI_PHUM: BatchAddress = {
  province: { code: '50', name_th: 'เชียงใหม่', name_en: 'Chiang Mai' },
  district: {
    code: '5001',
    province_code: '50',
    name_th: 'เมืองเชียงใหม่',
    name_en: 'Mueang Chiang Mai',
  },
  subdistrict: {
    code: '500101',
    district_code: '5001',
    province_code: '50',
    name_th: 'ศรีภูมิ',
    name_en: 'Si Phum',
    postal_codes: ['50200'],
  },
};

const BAN_MAI_PATHUM: BatchAddress = {
  province: { code: '13', name_th: 'ปทุมธานี', name_en: 'Pathum Thani' },
  district: {
    code: '1301',
    province_code: '13',
    name_th: 'เมืองปทุมธานี',
    name_en: 'Mueang Pathum Thani',
  },
  subdistrict: {
    code: '130106',
    district_code: '1301',
    province_code: '13',
    name_th: 'บ้านใหม่',
    name_en: 'Ban Mai',
    postal_codes: ['12000'],
  },
};

const BAN_MAI_NONTHABURI: BatchAddress = {
  province: { code: '12', name_th: 'นนทบุรี', name_en: 'Nonthaburi' },
  district: { code: '1206', province_code: '12', name_th: 'ปากเกร็ด', name_en: 'Pak Kret' },
  subdistrict: {
    code: '120602',
    district_code: '1206',
    province_code: '12',
    name_th: 'บ้านใหม่',
    name_en: 'Ban Mai',
    postal_codes: ['11120'],
  },
};

const CHATUCHAK: BatchAddress = {
  province: { code: '10', name_th: 'กรุงเทพมหานคร', name_en: 'Bangkok' },
  district: { code: '1030', province_code: '10', name_th: 'จตุจักร', name_en: 'Chatuchak' },
  subdistrict: {
    code: '103005',
    district_code: '1030',
    province_code: '10',
    name_th: 'จตุจักร',
    name_en: 'Chatuchak',
    postal_codes: ['10900', '10400'],
  },
};

const ADDRESS_BY_CODE: Record<string, BatchAddress> = {
  '104702': BANG_NA_NUEA,
  '104703': BANG_NA_TAI,
  '500101': SI_PHUM,
  '130106': BAN_MAI_PATHUM,
  '120602': BAN_MAI_NONTHABURI,
  '103005': CHATUCHAK,
};

function createMatcher(overrides: Partial<BatchMatcher> = {}): BatchMatcher {
  return {
    match: () => [],
    matchAbolished: () => [],
    address: (code) => ADDRESS_BY_CODE[code],
    search: () => [],
    ...overrides,
  };
}

const DEFAULT_COLUMNS = {
  subdistrict: 0,
  district: 1,
  province: 2,
  postalCode: 3,
};

describe('runBatchMatch', () => {
  test('marks a clean single active match as matched', () => {
    const receivedQueries: Array<Parameters<BatchMatcher['match']>[0]> = [];
    const matcher = createMatcher({
      match: (query) => {
        receivedQueries.push(query);
        return [SI_PHUM];
      },
    });

    const rows = runBatchMatch(
      [['  ศรีภูมิ ', 'เมืองเชียงใหม่', '', '  50200 ']],
      DEFAULT_COLUMNS,
      matcher,
    );

    expect(receivedQueries).toEqual([
      { subdistrict: 'ศรีภูมิ', district: 'เมืองเชียงใหม่', postalCode: '50200' },
    ]);
    expect(rows).toEqual([
      {
        index: 0,
        cells: ['  ศรีภูมิ ', 'เมืองเชียงใหม่', '', '  50200 '],
        query: {
          subdistrict: 'ศรีภูมิ',
          district: 'เมืองเชียงใหม่',
          province: '',
          postalCode: '50200',
        },
        status: 'matched',
        baseStatus: 'matched',
        selected: SI_PHUM,
        candidates: [SI_PHUM],
      },
    ]);
    expect(summarizeBatch(rows)).toEqual({
      total: 1,
      matched: 1,
      resolved: 0,
      ambiguous: 0,
      abolished: 0,
      unmatched: 0,
      needsReview: 0,
    });
  });

  test('marks multiple active matches as ambiguous and needing review', () => {
    const matcher = createMatcher({
      match: () => [BAN_MAI_PATHUM, BAN_MAI_NONTHABURI],
    });

    const rows = runBatchMatch(
      [['บ้านใหม่']],
      { subdistrict: 0, district: -1, province: -1, postalCode: -1 },
      matcher,
    );

    expect(rows[0]).toMatchObject({
      index: 0,
      status: 'ambiguous',
      baseStatus: 'ambiguous',
      candidates: [BAN_MAI_PATHUM, BAN_MAI_NONTHABURI],
      note: '2 active subdistricts match',
    });
    expect(rows[0]?.selected).toBeUndefined();
    expect(summarizeBatch(rows)).toEqual({
      total: 1,
      matched: 0,
      resolved: 0,
      ambiguous: 1,
      abolished: 0,
      unmatched: 0,
      needsReview: 1,
    });
  });

  test('pre-selects single successor for abolished subdistrict with needsReview 0', () => {
    const abolishedRecord: BatchAbolished = {
      code: '500199',
      name_th: 'ศรีภูมิเก่า',
      name_en: 'Si Phum Kao',
      level: 'subdistrict',
      parent_code: '5001',
      abolished_on: '2015-04-01',
      successors: ['500101', '500101'],
      successors_basis: 'notice',
      successors_in_force: '2015-04-01',
      successors_source: 'Royal Gazette',
    };

    const matcher = createMatcher({
      matchAbolished: () => [abolishedRecord],
    });

    const rows = runBatchMatch(
      [['ศรีภูมิเก่า', 'เมืองเชียงใหม่', 'เชียงใหม่', '']],
      DEFAULT_COLUMNS,
      matcher,
    );

    expect(rows[0]).toMatchObject({
      status: 'abolished',
      baseStatus: 'abolished',
      selected: SI_PHUM,
      candidates: [SI_PHUM],
    });
    expect(rows[0]?.note).toContain('2015-04-01');
    expect(rows[0]?.note).toContain('notice');
    expect(summarizeBatch(rows)).toEqual({
      total: 1,
      matched: 0,
      resolved: 0,
      ambiguous: 0,
      abolished: 1,
      unmatched: 0,
      needsReview: 0,
    });
  });

  test('leaves multiple abolished successors unselected until resolved', () => {
    const bangNaAbolished: BatchAbolished = {
      code: '104701',
      name_th: 'บางนา',
      name_en: 'Bang Na',
      level: 'subdistrict',
      parent_code: '1047',
      abolished_on: '2017-07-26',
      successors: ['104702', '104703'],
      successors_basis: 'name',
      successors_in_force: '2017-07-26',
      successors_source: 'BMA Notice',
    };

    const matcher = createMatcher({
      matchAbolished: () => [bangNaAbolished],
    });

    const rows = runBatchMatch(
      [['บางนา', 'บางนา', 'กรุงเทพมหานคร', '10260']],
      DEFAULT_COLUMNS,
      matcher,
    );

    expect(rows[0]).toMatchObject({
      status: 'abolished',
      baseStatus: 'abolished',
      selected: undefined,
      candidates: [BANG_NA_NUEA, BANG_NA_TAI],
    });
    expect(rows[0]?.note).toContain('2017-07-26');
    expect(rows[0]?.note).toContain('name');
    expect(summarizeBatch(rows).needsReview).toBe(1);

    const resolved = applyResolution(rows, 0, '104702', matcher);

    expect(resolved[0]).toMatchObject({
      status: 'resolved',
      baseStatus: 'abolished',
      selected: BANG_NA_NUEA,
    });
    expect(summarizeBatch(resolved)).toEqual({
      total: 1,
      matched: 0,
      resolved: 1,
      ambiguous: 0,
      abolished: 0,
      unmatched: 0,
      needsReview: 0,
    });
  });

  test('handles abolished subdistrict with 0 successors as needing review', () => {
    const abolishedNoSuccessors: BatchAbolished = {
      code: '999901',
      name_th: 'ตำบลยกเลิก',
      name_en: null,
      level: 'subdistrict',
      parent_code: '9999',
      abolished_on: '2010-01-01',
      successors: [],
      successors_basis: null,
      successors_in_force: null,
      successors_source: null,
    };

    const matcher = createMatcher({
      matchAbolished: () => [abolishedNoSuccessors],
    });

    const rows = runBatchMatch([['ตำบลยกเลิก', '', '', '']], DEFAULT_COLUMNS, matcher);

    expect(rows[0]).toMatchObject({
      status: 'abolished',
      baseStatus: 'abolished',
      selected: undefined,
      candidates: [],
    });
    expect(rows[0]?.note).toContain('2010-01-01');
    expect(summarizeBatch(rows).needsReview).toBe(1);
  });

  test('suggests relaxed active matches when postal code did not match', () => {
    const matcher = createMatcher({
      match: (query) => {
        if (query.postalCode) return [];
        return [SI_PHUM];
      },
    });

    const rows = runBatchMatch(
      [['ศรีภูมิ', 'เมืองเชียงใหม่', 'เชียงใหม่', '99999']],
      DEFAULT_COLUMNS,
      matcher,
    );

    expect(rows[0]).toMatchObject({
      status: 'unmatched',
      baseStatus: 'unmatched',
      candidates: [SI_PHUM],
      note: 'Postal code did not match — pick a suggested subdistrict',
    });
    expect(rows[0]?.selected).toBeUndefined();
    expect(summarizeBatch(rows).needsReview).toBe(1);
  });

  test('suggests deduplicated subdistrict results from search() on typo up to 5', () => {
    const searchResults: BatchSearchResult[] = [
      { level: 'province', area: SI_PHUM.province },
      { level: 'district', area: SI_PHUM.district },
      { level: 'subdistrict', area: SI_PHUM.subdistrict },
      { level: 'subdistrict', area: SI_PHUM.subdistrict },
      { level: 'subdistrict', area: BANG_NA_NUEA.subdistrict },
      { level: 'subdistrict', area: BANG_NA_TAI.subdistrict },
      { level: 'subdistrict', area: BAN_MAI_PATHUM.subdistrict },
      { level: 'subdistrict', area: BAN_MAI_NONTHABURI.subdistrict },
      { level: 'subdistrict', area: CHATUCHAK.subdistrict },
    ];

    const searchCalls: Array<{ query: string; options?: { limit?: number } }> = [];
    const matcher = createMatcher({
      search: (query, options) => {
        searchCalls.push({ query, options });
        return searchResults;
      },
    });

    const rows = runBatchMatch([['ศรีพูม', '', '', '']], DEFAULT_COLUMNS, matcher);

    expect(searchCalls).toEqual([{ query: 'ศรีพูม', options: { limit: 10 } }]);
    expect(rows[0]?.status).toBe('unmatched');
    expect(rows[0]?.baseStatus).toBe('unmatched');
    expect(rows[0]?.candidates).toEqual([
      SI_PHUM,
      BANG_NA_NUEA,
      BANG_NA_TAI,
      BAN_MAI_PATHUM,
      BAN_MAI_NONTHABURI,
    ]);
    expect(rows[0]?.note).toBeTruthy();
  });

  test('marks missing subdistrict cell as unmatched with note', () => {
    const matcher = createMatcher();

    const rows = runBatchMatch(
      [['   ', 'บางนา', 'กรุงเทพมหานคร', '10260']],
      DEFAULT_COLUMNS,
      matcher,
    );

    expect(rows[0]).toEqual({
      index: 0,
      cells: ['   ', 'บางนา', 'กรุงเทพมหานคร', '10260'],
      query: {
        subdistrict: '',
        district: 'บางนา',
        province: 'กรุงเทพมหานคร',
        postalCode: '10260',
      },
      status: 'unmatched',
      baseStatus: 'unmatched',
      candidates: [],
      note: 'Missing subdistrict name',
    });
  });
});

describe('applyResolution', () => {
  test('resolves via matcher.address fallback and restores baseStatus when cleared', () => {
    const matcher = createMatcher({
      match: () => [BAN_MAI_PATHUM, BAN_MAI_NONTHABURI],
    });

    const rows = runBatchMatch([['บ้านใหม่', '', '', '']], DEFAULT_COLUMNS, matcher);
    const resolved = applyResolution(rows, 0, '103005', matcher);

    expect(resolved[0]?.status).toBe('resolved');
    expect(resolved[0]?.selected).toEqual(CHATUCHAK);
    expect(rows[0]?.status).toBe('ambiguous');

    const cleared = applyResolution(resolved, 0, '', matcher);

    expect(cleared[0]?.status).toBe('ambiguous');
    expect(cleared[0]?.selected).toBeUndefined();
  });

  test('keeps candidates[0] selected when clearing a matched row', () => {
    const matcher = createMatcher({
      match: () => [SI_PHUM],
    });

    const rows = runBatchMatch([['ศรีภูมิ', '', '', '']], DEFAULT_COLUMNS, matcher);
    const overridden = applyResolution(rows, 0, '103005', matcher);
    expect(overridden[0]?.status).toBe('resolved');
    expect(overridden[0]?.selected).toEqual(CHATUCHAK);

    const restored = applyResolution(overridden, 0, '', matcher);
    expect(restored[0]?.status).toBe('matched');
    expect(restored[0]?.selected).toEqual(SI_PHUM);
  });
});

describe('buildExportTable', () => {
  test('preserves original columns, appends EXPORT_COLUMNS, and formats postal codes', () => {
    const matcher = createMatcher({
      match: (query) => (query.subdistrict === 'จตุจักร' ? [CHATUCHAK] : []),
    });

    const rows = runBatchMatch(
      [['จตุจักร', 'จตุจักร'], ['ไม่พบ']],
      { subdistrict: 0, district: 1, province: -1, postalCode: -1 },
      matcher,
    );

    const exported = buildExportTable(['subdistrict', 'district', 'extra'], rows);

    expect(exported.headers).toEqual(['subdistrict', 'district', 'extra', ...EXPORT_COLUMNS]);
    expect(exported.rows).toEqual([
      [
        'จตุจักร',
        'จตุจักร',
        '',
        '103005',
        '1030',
        '10',
        'จตุจักร',
        'จตุจักร',
        'กรุงเทพมหานคร',
        '10900 10400',
        'matched',
      ],
      ['ไม่พบ', '', '', '', '', '', '', '', '', '', 'unmatched'],
    ]);
  });
});
