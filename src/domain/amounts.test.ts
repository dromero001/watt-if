import { expect, it } from 'vitest';
import { parseDecimal, showDecimal } from './amounts.ts';

it('reads decimals with a comma or a point, without going through floating point', () => {
  expect([parseDecimal('0,1234', 6), parseDecimal('1.005', 3), parseDecimal('7', 3), parseDecimal(' 0,0005 ', 3)]).toEqual([123400, 1005, 7000, 1]);
});

it.each(['', '-1', '1.234,5', '1e3', 'abc', '0,', ','])('does not read %j', (text) => {
  expect(parseDecimal(text, 3)).toBeNull();
});

it('writes back what it read', () => {
  expect([showDecimal(123400, 6, ','), showDecimal(35_000_000, 6, ','), showDecimal(5, 3, '.'), showDecimal(0, 6, ',')]).toEqual(['0,1234', '35', '0.005', '0']);
});
