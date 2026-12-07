/** Which column of a parsed table holds each address part. -1 when the column is missing. */
export type ColumnMap = {
  subdistrict: number;
  district: number;
  province: number;
  postalCode: number;
};

type Delimiter = ',' | '\t' | ';';

const COLUMN_ORDER: (keyof ColumnMap)[] = ['subdistrict', 'district', 'province', 'postalCode'];

const COLUMN_KEYWORDS: Record<keyof ColumnMap, string[]> = {
  subdistrict: [
    'ตำบล',
    'แขวง',
    'ต.',
    'tambon',
    'tambol',
    'khwaeng',
    'subdistrict',
    'sub_district',
    'sub-district',
  ],
  district: ['อำเภอ', 'เขต', 'อ.', 'amphoe', 'amphur', 'amphure', 'khet', 'district'],
  province: ['จังหวัด', 'จ.', 'changwat', 'province'],
  postalCode: ['รหัสไปรษณีย์', 'ไปรษณีย์', 'ปณ', 'postal', 'postcode', 'zip', 'zipcode'],
};

const stripBom = (text: string) => (text.startsWith('\uFEFF') ? text.slice(1) : text);

/**
 * Reads the text of a CSV file, trying UTF-8 first and falling back to the legacy Thai
 * code page that Excel writes on Windows.
 *
 * @param bytes - The raw bytes of the file.
 * @returns The text, and the encoding that was used.
 */
export function decodeCsvBytes(bytes: Uint8Array): {
  text: string;
  encoding: 'utf-8' | 'windows-874';
} {
  try {
    const text = new TextDecoder('utf-8', { fatal: true }).decode(bytes);
    return { text: stripBom(text), encoding: 'utf-8' };
  } catch {
    return {
      text: stripBom(new TextDecoder('windows-874').decode(bytes)),
      encoding: 'windows-874',
    };
  }
}

/** The first line that holds anything, ignoring newlines inside quoted cells. */
function firstLine(text: string): string {
  let quoted = false;
  let start = 0;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];
    if (char === '"') quoted = !quoted;
    else if (char === '\n' && !quoted) {
      const line = text.slice(start, i);
      if (line.trim() !== '') return line;
      start = i + 1;
    }
  }

  return text.slice(start);
}

function countOutsideQuotes(line: string, target: string): number {
  let quoted = false;
  let count = 0;

  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (!quoted && char === target) count += 1;
  }

  return count;
}

function detectDelimiter(text: string): Delimiter {
  const line = firstLine(text);
  const tabs = countOutsideQuotes(line, '\t');
  const commas = countOutsideQuotes(line, ',');
  const semicolons = countOutsideQuotes(line, ';');

  if (tabs > 0 && tabs >= commas && tabs >= semicolons) return '\t';
  if (semicolons > commas) return ';';

  return ',';
}

function parseRecords(text: string, delimiter: Delimiter): string[][] {
  const records: string[][] = [];
  let record: string[] = [];
  let cell = '';
  let quoted = false;

  for (let i = 0; i < text.length; i += 1) {
    const char = text[i];

    if (quoted) {
      if (char !== '"') {
        cell += char;
        continue;
      }
      if (text[i + 1] === '"') {
        cell += '"';
        i += 1;
        continue;
      }
      quoted = false;
      continue;
    }

    if (char === '"' && cell === '') {
      quoted = true;
      continue;
    }
    if (char === delimiter) {
      record.push(cell);
      cell = '';
      continue;
    }
    if (char === '\r' || char === '\n') {
      if (char === '\r' && text[i + 1] === '\n') i += 1;
      record.push(cell);
      records.push(record);
      record = [];
      cell = '';
      continue;
    }
    cell += char;
  }

  if (cell !== '' || record.length > 0) {
    record.push(cell);
    records.push(record);
  }

  return records;
}

/**
 * Reads a CSV, TSV or semicolon separated table. The first non-empty record is the header.
 *
 * @param text - The file text, with or without a BOM.
 * @returns The trimmed headers, the rows padded to the header width, and the delimiter used.
 */
export function parseCsv(text: string): {
  headers: string[];
  rows: string[][];
  delimiter: Delimiter;
} {
  const clean = stripBom(text);
  if (clean.trim() === '') return { headers: [], rows: [], delimiter: ',' };

  const delimiter = detectDelimiter(clean);
  const records = parseRecords(clean, delimiter).filter(
    (row) => !row.every((cell) => cell.trim() === ''),
  );
  const [headerRow = [], ...body] = records;
  const headers = headerRow.map((cell) => cell.trim());
  const rows = body.map((row) =>
    row.length < headers.length
      ? row.concat(Array<string>(headers.length - row.length).fill(''))
      : row,
  );

  return { headers, rows, delimiter };
}

/**
 * Guesses which column holds each address part. Each column is used at most once, and the
 * subdistrict keywords are tried first so "subdistrict" never matches "district".
 *
 * @param headers - The header cells of a parsed table.
 * @returns The column index of each part, or -1 when the part has no column.
 */
export function guessColumns(headers: string[]): ColumnMap {
  const normalized = headers.map((header) => header.trim().toLowerCase());
  const used = new Set<number>();

  const find = (keywords: string[]) => {
    const index = normalized.findIndex(
      (header, i) => !used.has(i) && keywords.some((keyword) => header.includes(keyword)),
    );
    if (index !== -1) used.add(index);

    return index;
  };

  const map: ColumnMap = { subdistrict: -1, district: -1, province: -1, postalCode: -1 };
  for (const key of COLUMN_ORDER) map[key] = find(COLUMN_KEYWORDS[key]);

  return map;
}

/**
 * Keeps existing manual column selections when table headers have not changed; otherwise guesses.
 */
export function resolveColumns(
  prevHeaders: string[],
  prevColumns: ColumnMap,
  nextHeaders: string[],
): ColumnMap {
  const unchanged =
    prevHeaders.length > 0 &&
    prevHeaders.length === nextHeaders.length &&
    prevHeaders.every((header, i) => header === nextHeaders[i]);

  return unchanged ? prevColumns : guessColumns(nextHeaders);
}

/**
 * Wraps one cell in quotes when it holds the delimiter, a quote or a line break.
 *
 * @param text - The cell text.
 * @param delimiter - The delimiter of the file the cell is written to.
 * @returns The cell, ready to be joined.
 */
export function csvCell(text: string, delimiter: ',' | '\t' = ','): string {
  const needsQuotes = text.includes(delimiter) || /["\n\r]/.test(text);

  return needsQuotes ? `"${text.replaceAll('"', '""')}"` : text;
}

/**
 * Writes a table back as CSV or TSV, with a BOM by default so Excel reads Thai correctly.
 *
 * @param headers - The header cells.
 * @param rows - The body rows.
 * @param options - The delimiter, and whether to prepend a BOM.
 * @returns The file text.
 */
export function serializeCsv(
  headers: string[],
  rows: string[][],
  options: { delimiter?: ',' | '\t'; bom?: boolean } = {},
): string {
  const { delimiter = ',', bom = true } = options;
  const lines = [headers, ...rows].map((row) =>
    row.map((cell) => csvCell(cell, delimiter)).join(delimiter),
  );

  return `${bom ? '\uFEFF' : ''}${lines.join('\n')}`;
}
