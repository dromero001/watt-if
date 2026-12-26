import { clockHour, type Day, periodOf } from './calendar.ts';
import type { Reading } from './consumption.ts';

/**
 * What if up to `wh` of every day's peak consumption happened at `toHour` instead? Each peak hour gives in proportion to
 * what it used. Not a watt-hour is created or lost, and no day gives more than it had.
 */
export function moveOutOfPeak(readings: readonly Reading[], wh: number, toHour: number): Reading[] {
  const byDay = Map.groupBy(readings, (reading) => reading.day);
  return [...byDay].flatMap(([day, ofDay]) => moveOneDay(day, ofDay, wh, toHour));
}

function moveOneDay(day: Day, readings: readonly Reading[], wh: number, toHour: number): Reading[] {
  const isPeak = (reading: Reading) => periodOf(day, reading.slot) === 'peak';
  const target = readings.find((reading) => clockHour(day, reading.slot) === toHour);
  const available = readings.filter(isPeak).reduce((sum, reading) => sum + reading.wh, 0);
  const moving = Math.min(wh, available);
  if (!target || isPeak(target) || moving === 0) return [...readings];

  let before = 0;
  let given = 0;
  return readings
    .map((reading) => {
      if (!isPeak(reading)) return reading;
      before += reading.wh;
      const givenSoFar = Math.floor((moving * before) / available); // cumulative, so the roundings add up exactly
      const gives = givenSoFar - given;
      given = givenSoFar;
      return { ...reading, wh: reading.wh - gives };
    })
    .map((reading) => (reading.slot === target.slot ? { ...reading, wh: reading.wh + moving } : reading));
}
