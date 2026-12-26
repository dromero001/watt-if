import { afterEach, expect, it, vi } from 'vitest';
import { slotKey } from '../domain/consumption.ts';
import { fetchPvpc, monthsOf, readPvpc } from './pvpc.ts';

function answer(first: number, hours: number, offset: (hour: number) => string) {
  const values = Array.from({ length: hours }, (_, n) => {
    const local = new Date(first + n * 3_600_000 + Number(offset(n).slice(1, 3)) * 3_600_000);
    return { value: 100 + n + 0.25, percentage: 1, datetime: `${local.toISOString().slice(0, 23)}${offset(n)}` };
  });
  return { included: [{ id: '600', attributes: { values: [] } }, { id: '1001', attributes: { values } }] };
}

afterEach(() => vi.unstubAllGlobals());

it('numbers the 25 hours of the day the clocks go back, whatever order they come in', () => {
  const october = answer(Date.UTC(2026, 9, 24, 22), 25, (n) => (n < 3 ? '+02:00' : '+01:00'));
  october.included[1]?.attributes.values.reverse();
  const prices = readPvpc(october);
  expect(prices.size).toBe(25);
  expect([0, 2, 3, 24].map((slot) => prices.get(slotKey('2026-10-25', slot)))).toEqual([100_250, 102_250, 103_250, 124_250]);
});

it('leaves out a day that comes incomplete', () => {
  expect(readPvpc(answer(Date.UTC(2026, 10, 1, 23), 20, () => '+01:00')).size).toBe(0);
});

it.each([null, {}, { included: [] }, { included: [{ id: '1001', attributes: { values: [{ value: 'x' }] } }] }])('refuses an answer it does not know: %j', (strange) => {
  expect(() => readPvpc(strange)).toThrow('Unexpected answer');
});

it('asks month by month, and only for the days it needs', async () => {
  const days = ['2026-10-30', '2026-10-31', '2026-11-01'];
  expect(monthsOf(days)).toEqual([{ first: '2026-10-30', last: '2026-10-31' }, { first: '2026-11-01', last: '2026-11-01' }]);
  const asked: string[] = [];
  vi.stubGlobal('fetch', async (url: string) => {
    asked.push(new URL(url).search);
    return Response.json(answer(Date.UTC(2026, 9, 31, 23), 24, () => '+01:00'));
  });
  expect((await fetchPvpc(days)).size).toBe(24);
  expect(asked).toEqual(['?start_date=2026-10-30T00:00&end_date=2026-10-31T23:59&time_trunc=hour', '?start_date=2026-11-01T00:00&end_date=2026-11-01T23:59&time_trunc=hour']);
});

it('fails when the service fails', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }));
  await expect(fetchPvpc(['2026-11-01'])).rejects.toThrow('500');
});
