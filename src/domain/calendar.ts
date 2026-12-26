/** A local day in mainland Spain, as `2026-10-25`. */
export type Day = string;

/** The three energy periods of the Spanish 2.0TD tariff: punta, llano and valle. */
export type Period = 'peak' | 'mid' | 'low';

export const PERIODS: readonly Period[] = ['peak', 'mid', 'low'];

const DAY_MS = 86_400_000;

function utc(day: Day): Date {
  return new Date(`${day}T00:00:00Z`);
}

export function isDay(text: string): boolean {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const date = utc(text);
  return !Number.isNaN(date.getTime()) && date.toISOString().startsWith(text);
}

export function addDays(day: Day, days: number): Day {
  return new Date(utc(day).getTime() + days * DAY_MS).toISOString().slice(0, 10);
}

export function daysInYear(year: number): number {
  return new Date(Date.UTC(year, 1, 29)).getUTCMonth() === 1 ? 366 : 365;
}

function isLastSundayOf(month: number, day: Day): boolean {
  const date = utc(day);
  return date.getUTCMonth() + 1 === month && date.getUTCDay() === 0 && date.getUTCDate() > 24;
}

/** How many hours the day has: 23 when the clocks go forward, 25 when they go back. */
export function slotsIn(day: Day): 23 | 24 | 25 {
  if (isLastSundayOf(3, day)) return 23;
  if (isLastSundayOf(10, day)) return 25;
  return 24;
}

/** What the clock says when the n-th hour of the day starts (`slot` counts from 0). */
export function clockHour(day: Day, slot: number): number {
  const slots = slotsIn(day);
  if (slots === 23 && slot >= 2) return slot + 1;
  if (slots === 25 && slot >= 3) return slot - 1;
  return slot;
}

/**
 * National holidays that count as low period all day. CNMC Circular 3/2020, article 7: those with a fixed date that the
 * regions cannot replace, and 6 January. Good Friday has no fixed date, so it is an ordinary day here.
 */
const HOLIDAYS = new Set(['01-01', '01-06', '05-01', '08-15', '10-12', '11-01', '12-06', '12-08', '12-25']);

export function isLowAllDay(day: Day): boolean {
  const weekday = utc(day).getUTCDay();
  return weekday === 0 || weekday === 6 || HOLIDAYS.has(day.slice(5));
}

/** The period on a working day, in mainland Spain, the Balearic and the Canary Islands. Ceuta and Melilla differ. */
export function workingDayPeriod(hour: number): Period {
  if (hour < 8) return 'low';
  if ((hour >= 10 && hour < 14) || (hour >= 18 && hour < 22)) return 'peak';
  return 'mid';
}

export function periodOf(day: Day, slot: number): Period {
  return isLowAllDay(day) ? 'low' : workingDayPeriod(clockHour(day, slot));
}
