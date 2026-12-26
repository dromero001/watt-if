import { describe, expect, it } from 'vitest';
import { addDays, clockHour, daysInYear, isDay, periodOf, slotsIn } from './calendar.ts';

describe('the days the clocks change', () => {
  it('has 23 hours on the last Sunday of March and 25 on the last of October', () => {
    expect([slotsIn('2026-03-29'), slotsIn('2026-10-25'), slotsIn('2026-10-18'), slotsIn('2026-03-22')]).toEqual([23, 25, 24, 24]);
  });

  it('skips two in the morning in March', () => {
    expect([1, 2, 22].map((slot) => clockHour('2026-03-29', slot))).toEqual([1, 3, 23]);
  });

  it('goes through two in the morning twice in October', () => {
    expect([1, 2, 3, 4, 24].map((slot) => clockHour('2026-10-25', slot))).toEqual([1, 2, 2, 3, 23]);
  });

  it('agrees with the time zone database for ten years', () => {
    const madrid = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', hour: 'numeric', hourCycle: 'h23' });
    let instant = Date.UTC(2024, 11, 31, 23);
    for (let day = '2025-01-01'; day < '2035-01-01'; day = addDays(day, 1)) {
      for (let slot = 0; slot < slotsIn(day); slot++) {
        if (clockHour(day, slot) !== Number(madrid.format(instant))) throw new Error(`${day} slot ${slot}`);
        instant += 3_600_000;
      }
    }
  });
});

describe('periods of the 2.0TD tariff (CNMC Circular 3/2020, article 7)', () => {
  it('follows the timetable on a working day', () => {
    const letters = Array.from({ length: 24 }, (_, hour) => periodOf('2026-11-04', hour)[0]).join('');
    expect(letters).toBe('llllllllmmppppmmmmppppmm');
  });

  it.each(['2026-11-07', '2026-11-08', '2026-10-12', '2026-01-06', '2026-12-25'])('is low all day on %s', (day) => {
    expect(periodOf(day, 11)).toBe('low');
  });

  it('treats Good Friday, which has no fixed date, as a working day', () => {
    expect(periodOf('2026-04-03', 11)).toBe('peak');
  });
});

it('knows a real day from an impossible one', () => {
  expect([isDay('2028-02-29'), isDay('2026-02-29'), isDay('2026-13-01'), isDay('hello')]).toEqual([true, false, false, false]);
  expect([daysInYear(2028), daysInYear(2026), daysInYear(2100)]).toEqual([366, 365, 365]);
});
