export type BatchArea = { code: string; name_th: string; name_en: string };

export type BatchDistrict = BatchArea & { province_code: string };

export type BatchSubdistrict = BatchArea & {
  district_code: string;
  province_code: string;
  postal_codes: string[];
};

export type BatchAddress = {
  province: BatchArea;
  district: BatchDistrict;
  subdistrict: BatchSubdistrict;
};

export type BatchAbolished = {
  code: string;
  name_th: string;
  name_en: string | null;
  level: 'province' | 'district' | 'subdistrict';
  parent_code: string | null;
  abolished_on: string;
  successors: string[];
  successors_basis: 'notice' | 'name' | null;
  successors_in_force: string | null;
  successors_source: string | null;
};

export type BatchSearchResult =
  | { level: 'province'; area: BatchArea }
  | { level: 'district'; area: BatchDistrict }
  | { level: 'subdistrict'; area: BatchSubdistrict };

export type BatchMatcher = {
  match: (query: {
    subdistrict: string;
    district?: string;
    province?: string;
    postalCode?: string;
  }) => BatchAddress[];
  matchAbolished: (query: {
    subdistrict: string;
    district?: string;
    province?: string;
    postalCode?: string;
  }) => BatchAbolished[];
  address: (subdistrictCode: string) => BatchAddress | undefined;
  search: (query: string, options?: { limit?: number }) => BatchSearchResult[];
};

export type MatchStatus = 'matched' | 'resolved' | 'ambiguous' | 'abolished' | 'unmatched';

export type BatchQuery = {
  subdistrict: string;
  district: string;
  province: string;
  postalCode: string;
};

export type BatchRow = {
  index: number;
  cells: string[];
  query: BatchQuery;
  status: MatchStatus;
  baseStatus: Exclude<MatchStatus, 'resolved'>;
  selected?: BatchAddress;
  candidates: BatchAddress[];
  note?: string;
};

export type BatchSummary = {
  total: number;
  matched: number;
  resolved: number;
  ambiguous: number;
  abolished: number;
  unmatched: number;
  needsReview: number;
};

export const EXPORT_COLUMNS = [
  'dopa_subdistrict_code',
  'dopa_district_code',
  'dopa_province_code',
  'dopa_subdistrict',
  'dopa_district',
  'dopa_province',
  'dopa_postal_codes',
  'match_status',
] as const;

type MatchInput = Parameters<BatchMatcher['match']>[0];

function readCell(cells: string[], col: number): string {
  return col >= 0 ? (cells[col] ?? '').trim() : '';
}

function buildMatchInput(query: BatchQuery, includePostalCode = true): MatchInput {
  const input: MatchInput = { subdistrict: query.subdistrict };

  if (query.district) input.district = query.district;
  if (query.province) input.province = query.province;
  if (includePostalCode && query.postalCode) input.postalCode = query.postalCode;

  return input;
}

function collectSuccessors(
  abolished: BatchAbolished[],
  matcher: Pick<BatchMatcher, 'address'>,
): BatchAddress[] {
  const seen = new Set<string>();
  const resolved: BatchAddress[] = [];

  for (const record of abolished) {
    for (const code of record.successors) {
      const addr = matcher.address(code);

      if (addr && !seen.has(addr.subdistrict.code)) {
        seen.add(addr.subdistrict.code);
        resolved.push(addr);
      }
    }
  }

  return resolved;
}

function formatAbolishedNote(first: BatchAbolished, successorCount: number): string {
  const basis = first.successors_basis ? ` (${first.successors_basis})` : '';
  let detail = 'no active successor';

  if (successorCount === 1) {
    detail = '1 successor pre-selected';
  } else if (successorCount > 1) {
    detail = `${successorCount} successors — select one`;
  }

  return `Abolished ${first.abolished_on}${basis} — ${detail}`;
}

function collectSearchSuggestions(
  subdistrict: string,
  matcher: Pick<BatchMatcher, 'search' | 'address'>,
): BatchAddress[] {
  const results = matcher.search(subdistrict, { limit: 10 });
  const seen = new Set<string>();
  const suggestions: BatchAddress[] = [];

  for (const entry of results) {
    if (entry.level !== 'subdistrict') continue;

    const addr = matcher.address(entry.area.code);

    if (addr && !seen.has(addr.subdistrict.code)) {
      seen.add(addr.subdistrict.code);
      suggestions.push(addr);

      if (suggestions.length >= 5) break;
    }
  }

  return suggestions;
}

function matchSingleRow(
  cells: string[],
  index: number,
  columns: { subdistrict: number; district: number; province: number; postalCode: number },
  matcher: BatchMatcher,
): BatchRow {
  const query: BatchQuery = {
    subdistrict: readCell(cells, columns.subdistrict),
    district: readCell(cells, columns.district),
    province: readCell(cells, columns.province),
    postalCode: readCell(cells, columns.postalCode),
  };

  if (!query.subdistrict) {
    return {
      index,
      cells,
      query,
      status: 'unmatched',
      baseStatus: 'unmatched',
      candidates: [],
      note: 'Missing subdistrict name',
    };
  }

  const matchInput = buildMatchInput(query);
  const active = matcher.match(matchInput);

  if (active.length === 1) {
    return {
      index,
      cells,
      query,
      status: 'matched',
      baseStatus: 'matched',
      selected: active[0],
      candidates: active,
    };
  }

  if (active.length > 1) {
    return {
      index,
      cells,
      query,
      status: 'ambiguous',
      baseStatus: 'ambiguous',
      candidates: active,
      note: `${active.length} active subdistricts match`,
    };
  }

  const abolished = matcher.matchAbolished(matchInput);
  const firstAbolished = abolished[0];

  if (firstAbolished) {
    const successors = collectSuccessors(abolished, matcher);
    const note = formatAbolishedNote(firstAbolished, successors.length);

    return {
      index,
      cells,
      query,
      status: 'abolished',
      baseStatus: 'abolished',
      selected: successors.length === 1 ? successors[0] : undefined,
      candidates: successors,
      note,
    };
  }

  if (query.postalCode) {
    const relaxed = matcher.match(buildMatchInput(query, false));

    if (relaxed.length > 0) {
      return {
        index,
        cells,
        query,
        status: 'unmatched',
        baseStatus: 'unmatched',
        candidates: relaxed,
        note: 'Postal code did not match — pick a suggested subdistrict',
      };
    }
  }

  const suggestions = collectSearchSuggestions(query.subdistrict, matcher);

  if (suggestions.length > 0) {
    const plural = suggestions.length === 1 ? '' : 's';

    return {
      index,
      cells,
      query,
      status: 'unmatched',
      baseStatus: 'unmatched',
      candidates: suggestions,
      note: `No exact match — ${suggestions.length} similar subdistrict${plural} suggested`,
    };
  }

  return {
    index,
    cells,
    query,
    status: 'unmatched',
    baseStatus: 'unmatched',
    candidates: [],
  };
}

export function runBatchMatch(
  rows: string[][],
  columns: { subdistrict: number; district: number; province: number; postalCode: number },
  matcher: BatchMatcher,
): BatchRow[] {
  return rows.map((cells, index) => matchSingleRow(cells, index, columns, matcher));
}

export function applyResolution(
  rows: BatchRow[],
  index: number,
  subdistrictCode: string,
  matcher: Pick<BatchMatcher, 'address'>,
): BatchRow[] {
  return rows.map((row) => {
    if (row.index !== index) return row;

    if (!subdistrictCode) {
      return {
        ...row,
        status: row.baseStatus,
        selected: row.baseStatus === 'matched' ? row.candidates[0] : undefined,
      };
    }

    const found =
      row.candidates.find((candidate) => candidate.subdistrict.code === subdistrictCode) ??
      matcher.address(subdistrictCode);

    if (!found) return row;

    return {
      ...row,
      status: 'resolved',
      selected: found,
    };
  });
}

export function summarizeBatch(rows: BatchRow[]): BatchSummary {
  const summary: BatchSummary = {
    total: rows.length,
    matched: 0,
    resolved: 0,
    ambiguous: 0,
    abolished: 0,
    unmatched: 0,
    needsReview: 0,
  };

  for (const row of rows) {
    summary[row.status] += 1;

    if (
      row.status === 'ambiguous' ||
      row.status === 'unmatched' ||
      (row.status === 'abolished' && !row.selected)
    ) {
      summary.needsReview += 1;
    }
  }

  return summary;
}

export function buildExportTable(
  headers: string[],
  rows: BatchRow[],
): { headers: string[]; rows: string[][] } {
  const exportHeaders = [...headers, ...EXPORT_COLUMNS];

  const exportRows = rows.map((row) => {
    const originalCells = Array.from({ length: headers.length }, (_, i) => row.cells[i] ?? '');
    const selected = row.selected;

    const dopaCells = selected
      ? [
          selected.subdistrict.code,
          selected.district.code,
          selected.province.code,
          selected.subdistrict.name_th,
          selected.district.name_th,
          selected.province.name_th,
          selected.subdistrict.postal_codes.join(' '),
        ]
      : ['', '', '', '', '', '', ''];

    return [...originalCells, ...dopaCells, row.status];
  });

  return { headers: exportHeaders, rows: exportRows };
}
