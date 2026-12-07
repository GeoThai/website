import { expect, test } from 'bun:test';

import {
  csvCell,
  decodeCsvBytes,
  guessColumns,
  parseCsv,
  resolveColumns,
  serializeCsv,
} from './csv';

test('decodeCsvBytes reads UTF-8 with and without a BOM', () => {
  const encoder = new TextEncoder();

  expect(decodeCsvBytes(encoder.encode('\uFEFFa,b'))).toEqual({ text: 'a,b', encoding: 'utf-8' });
  expect(decodeCsvBytes(encoder.encode('a,b'))).toEqual({ text: 'a,b', encoding: 'utf-8' });
});

test('decodeCsvBytes falls back to windows-874 for legacy Thai bytes', () => {
  const thai = new Uint8Array([0xa1, 0xc3, 0xd8, 0xa7, 0xe0, 0xb7, 0xbe]);

  expect(decodeCsvBytes(thai)).toEqual({ text: 'กรุงเทพ', encoding: 'windows-874' });
});

test('parseCsv reads a comma separated table', () => {
  expect(parseCsv('name,value\na,1\nb,2')).toEqual({
    headers: ['name', 'value'],
    rows: [
      ['a', '1'],
      ['b', '2'],
    ],
    delimiter: ',',
  });
});

test('parseCsv detects a tab separated table', () => {
  expect(parseCsv('name\tvalue\na\t1').delimiter).toBe('\t');
  expect(parseCsv('name\tvalue\na\t1').rows).toEqual([['a', '1']]);
});

test('parseCsv detects a semicolon separated table', () => {
  expect(parseCsv('name;value\na;1').delimiter).toBe(';');
  expect(parseCsv('name;value\na;1').rows).toEqual([['a', '1']]);
});

test('parseCsv keeps quoted commas inside one cell', () => {
  expect(parseCsv('name,note\na,"x, y"').rows).toEqual([['a', 'x, y']]);
});

test('parseCsv unescapes doubled quotes', () => {
  expect(parseCsv('name,note\na,"say ""hi"""').rows).toEqual([['a', 'say "hi"']]);
});

test('parseCsv keeps a newline inside a quoted cell', () => {
  expect(parseCsv('name,note\na,"line1\nline2"').rows).toEqual([['a', 'line1\nline2']]);
});

test('parseCsv reads CRLF line endings', () => {
  expect(parseCsv('name,value\r\na,1\r\n')).toEqual({
    headers: ['name', 'value'],
    rows: [['a', '1']],
    delimiter: ',',
  });
});

test('parseCsv strips a leading BOM', () => {
  expect(parseCsv('\uFEFFname,value\na,1').headers).toEqual(['name', 'value']);
});

test('parseCsv trims headers and pads short rows', () => {
  const parsed = parseCsv(' name , value \na,1\nb');

  expect(parsed.headers).toEqual(['name', 'value']);
  expect(parsed.rows).toEqual([
    ['a', '1'],
    ['b', ''],
  ]);
});

test('parseCsv keeps the raw text of data cells', () => {
  expect(parseCsv('name,value\n a ,  1 ').rows).toEqual([[' a ', '  1 ']]);
});

test('parseCsv skips blank lines and returns nothing for empty input', () => {
  expect(parseCsv('')).toEqual({ headers: [], rows: [], delimiter: ',' });
  expect(parseCsv('  \n ')).toEqual({ headers: [], rows: [], delimiter: ',' });
  expect(parseCsv('name,value\n\n a , 1 \n\n').rows).toEqual([[' a ', ' 1 ']]);
});

test('guessColumns reads Thai headers', () => {
  expect(guessColumns(['ตำบล', 'อำเภอ', 'จังหวัด', 'รหัสไปรษณีย์'])).toEqual({
    subdistrict: 0,
    district: 1,
    province: 2,
    postalCode: 3,
  });
});

test('guessColumns reads English headers without subdistrict stealing district', () => {
  expect(guessColumns(['subdistrict', 'district', 'province', 'postal_code'])).toEqual({
    subdistrict: 0,
    district: 1,
    province: 2,
    postalCode: 3,
  });
  expect(guessColumns(['district', 'sub_district', 'province'])).toEqual({
    subdistrict: 1,
    district: 0,
    province: 2,
    postalCode: -1,
  });
});

test('guessColumns reads Bangkok headers', () => {
  expect(guessColumns(['แขวง', 'เขต', 'จ.'])).toEqual({
    subdistrict: 0,
    district: 1,
    province: 2,
    postalCode: -1,
  });
});

test('guessColumns returns -1 for missing columns', () => {
  expect(guessColumns(['name', 'note'])).toEqual({
    subdistrict: -1,
    district: -1,
    province: -1,
    postalCode: -1,
  });
});

test('resolveColumns preserves manual selections when headers stay unchanged', () => {
  const manual = { subdistrict: 0, district: 1, province: 2, postalCode: -1 };

  expect(resolveColumns(['col_a', 'col_b', 'col_c'], manual, ['col_a', 'col_b', 'col_c'])).toEqual(
    manual,
  );
  expect(resolveColumns(['col_a', 'col_b'], manual, ['ตำบล', 'อำเภอ', 'จังหวัด'])).toEqual({
    subdistrict: 0,
    district: 1,
    province: 2,
    postalCode: -1,
  });
  expect(resolveColumns([], manual, ['แขวง', 'เขต', 'จังหวัด'])).toEqual({
    subdistrict: 0,
    district: 1,
    province: 2,
    postalCode: -1,
  });
  expect(resolveColumns(['col_a', 'col_b'], manual, [])).toEqual({
    subdistrict: -1,
    district: -1,
    province: -1,
    postalCode: -1,
  });
});

test('csvCell quotes only what the delimiter cannot carry', () => {
  expect(csvCell('plain')).toBe('plain');
  expect(csvCell('a,b')).toBe('"a,b"');
  expect(csvCell('say "hi"')).toBe('"say ""hi"""');
  expect(csvCell('a\nb')).toBe('"a\nb"');
  expect(csvCell('a\rb')).toBe('"a\rb"');
  expect(csvCell('a\tb', '\t')).toBe('"a\tb"');
  expect(csvCell('a,b', '\t')).toBe('a,b');
});

test('serializeCsv writes a BOM by default and can omit it', () => {
  const headers = ['name', 'value'];
  const rows = [['a', '1']];

  expect(serializeCsv(headers, rows)).toBe('\uFEFFname,value\na,1');
  expect(serializeCsv(headers, rows, { bom: false })).toBe('name,value\na,1');
});

test('serializeCsv writes tabs and quotes cells that need it', () => {
  expect(serializeCsv(['name', 'value'], [['a, b', '1']], { delimiter: '\t', bom: false })).toBe(
    'name\tvalue\na, b\t1',
  );
  expect(serializeCsv(['name'], [['say "hi"']], { bom: false })).toBe('name\n"say ""hi"""');
});
