import type { HourlyPrices } from '../domain/bill.ts';
import { type Day, slotsIn } from '../domain/calendar.ts';
import { type SlotKey, slotKey } from '../domain/consumption.ts';

const API = 'https://apidatos.ree.es/es/datos/mercados/precios-mercados-tiempo-real';
const PVPC = '1001';
const PATIENCE_MS = 20_000;

/** The API gives one month at most, so a longer stretch is asked for month by month. */
export function monthsOf(days: readonly Day[]): { first: Day; last: Day }[] {
  return [...Map.groupBy(days, (day) => day.slice(0, 7)).values()].map((month) => ({
    first: month.reduce((a, b) => (a < b ? a : b)),
    last: month.reduce((a, b) => (a > b ? a : b)),
  }));
}

/**
 * Official hourly prices of the regulated tariff (PVPC, mainland), published by Red Eléctrica. Each month is handed over
 * as it arrives, so if one fails the ones before are not lost.
 */
export async function fetchPvpc(days: readonly Day[], onPrices: (prices: HourlyPrices) => void): Promise<void> {
  for (const { first, last } of monthsOf(days)) {
    const url = `${API}?start_date=${first}T00:00&end_date=${last}T23:59&time_trunc=hour`;
    const response = await fetch(url, { signal: AbortSignal.timeout(PATIENCE_MS) });
    if (!response.ok) throw new Error(`Red Eléctrica answered ${response.status}`);
    onPrices(readPvpc(await response.json()));
  }
}

/** Hours are numbered by their order in the day: the day with 25 has two that the clock calls the same. */
export function readPvpc(answer: unknown): HourlyPrices {
  const byDay = Map.groupBy(valuesOf(answer), (value) => value.datetime.slice(0, 10));
  const prices = new Map<SlotKey, number>();
  for (const [day, values] of byDay) {
    if (values.length !== slotsIn(day)) continue; // without all its hours there is no telling which is which
    const inOrder = values.toSorted((a, b) => Date.parse(a.datetime) - Date.parse(b.datetime));
    for (const [slot, { value }] of inOrder.entries()) prices.set(slotKey(day, slot), Math.round(value * 1000)); // €/MWh to µ€/kWh
  }
  return prices;
}

interface PriceValue {
  readonly value: number;
  readonly datetime: string;
}

function valuesOf(answer: unknown): PriceValue[] {
  if (!isRecord(answer) || !Array.isArray(answer['included'])) throw new Error('Unexpected answer from Red Eléctrica');
  const series: unknown = answer['included'].find((item: unknown) => isRecord(item) && item['id'] === PVPC);
  const attributes = isRecord(series) ? series['attributes'] : undefined;
  const values = isRecord(attributes) ? attributes['values'] : undefined;
  if (!Array.isArray(values) || !values.every(isPriceValue)) throw new Error('Unexpected answer from Red Eléctrica');
  return values;
}

function isPriceValue(value: unknown): value is PriceValue {
  return isRecord(value) && typeof value['value'] === 'number' && typeof value['datetime'] === 'string';
}

function isRecord(value: unknown): value is Record<string, unknown> {
  return typeof value === 'object' && value !== null;
}
