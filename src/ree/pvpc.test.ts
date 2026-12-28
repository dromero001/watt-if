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
  const found: number[] = [];
  await fetchPvpc(days, (prices) => found.push(prices.size));
  expect(found).toEqual([24, 24]);
  expect(asked).toEqual(['?start_date=2026-10-30T00:00&end_date=2026-10-31T23:59&time_trunc=hour', '?start_date=2026-11-01T00:00&end_date=2026-11-01T23:59&time_trunc=hour']);
});

it('fails when the service fails', async () => {
  vi.stubGlobal('fetch', async () => new Response('', { status: 500 }));
  await expect(fetchPvpc(['2026-11-01'], () => undefined)).rejects.toThrow('500');
});

it('hands over each month as it arrives, so that a failure does not lose the ones before', async () => {
  let asked = 0;
  vi.stubGlobal('fetch', async () => (++asked === 1 ? Response.json(answer(Date.UTC(2026, 9, 30, 23), 24, () => '+01:00')) : new Response('', { status: 503 })));
  const found: number[] = [];
  await expect(fetchPvpc(['2026-10-31', '2026-11-01'], (prices) => found.push(prices.size))).rejects.toThrow('503');
  expect(found).toEqual([24]);
});

it('does not wait for ever for an answer that never comes', async () => {
  const given: (AbortSignal | null | undefined)[] = [];
  vi.stubGlobal('fetch', async (_: string, init?: RequestInit) => {
    given.push(init?.signal);
    return new Response('', { status: 500 });
  });
  await expect(fetchPvpc(['2026-11-01'], () => undefined)).rejects.toThrow();
  expect(given[0]).toBeInstanceOf(AbortSignal);
});
