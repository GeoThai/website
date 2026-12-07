import { expect, test } from 'bun:test';

import { bytes, count, num, plural } from './format';

test('num adds thousands separators', () => {
  expect(num(7436)).toBe('7,436');
});

test('count picks singular for one, plural otherwise', () => {
  expect(count(1, 'district')).toBe('1 district');
  expect(count(0, 'district')).toBe('0 districts');
  expect(count(1200, 'place matches', 'places match')).toBe('1,200 places match');
});

test('plural returns only the noun', () => {
  expect(plural(1, 'province')).toBe('province');
  expect(plural(2, 'province')).toBe('provinces');
});

test('bytes formats binary sizes like the GitHub release pages', () => {
  expect(bytes(512)).toBe('512 B');
  expect(bytes(1024)).toBe('1.0 kB');
  expect(bytes(2912)).toBe('2.8 kB');
  expect(bytes(156617)).toBe('153 kB');
  expect(bytes(186447)).toBe('182 kB');
  expect(bytes(618836)).toBe('604 kB');
  expect(bytes(2296680)).toBe('2.2 MB');
  expect(bytes(16716809)).toBe('15.9 MB');
});
