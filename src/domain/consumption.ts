import { addDays, clockHour, type Day, isLowAllDay, slotsIn } from './calendar.ts';

export interface Reading {
  readonly day: Day;
  /** The n-th hour of the day, from 0. Not the clock: the day the clocks go back has 25. */
  readonly slot: number;
  readonly wh: number;
}

export type SlotKey = `${Day}#${number}`;

export function slotKey(day: Day, slot: number): SlotKey {
  return `${day}#${slot}`;
}

export function daysOf(readings: readonly Reading[]): Day[] {
  return [...new Set(readings.map((reading) => reading.day))].toSorted();
}

/** Hours without a reading between the first and the last day. A comparison is only as good as the data behind it. */
export function missingHours(readings: readonly Reading[]): number {
  const days = daysOf(readings);
  const first = days[0];
  const last = days.at(-1);
  if (first === undefined || last === undefined) return 0;
  let expected = 0;
  for (let day = first; day <= last; day = addDays(day, 1)) expected += slotsIn(day);
  return expected - readings.length;
}

export function totalWh(readings: readonly Reading[]): number {
  return readings.reduce((sum, reading) => sum + reading.wh, 0);
}

/** Average Wh for each hour of the clock, on working days only: the days in which the hour matters. */
export function workingDayProfile(readings: readonly Reading[]): number[] {
  const sums = Array.from({ length: 24 }, () => 0);
  const days = new Set<Day>();
  for (const { day, slot, wh } of readings) {
    if (isLowAllDay(day)) continue;
    days.add(day);
    const hour = clockHour(day, slot);
    sums[hour] = (sums[hour] ?? 0) + wh;
  }
  return sums.map((sum) => (days.size === 0 ? 0 : Math.round(sum / days.size)));
}
