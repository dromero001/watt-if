import { describe, expect, it } from 'vitest';
import { billFor, type Offer, type Taxes } from './bill.ts';
import { addDays, slotsIn } from './calendar.ts';
import { missingHours, type Reading, slotKey, totalWh, workingDayProfile } from './consumption.ts';
import { moveOutOfPeak } from './shift.ts';

const NO_TAXES: Taxes = { electricity: 0, vat: 0 };
const NO_POWER = { dayW: 0, nightW: 0 };
const NO_CHARGES = { socialBonus: 0, meter: 0 };
const NO_PRICES = new Map();

function everyHour(first: string, days: number, wh: number): Reading[] {
  return Array.from({ length: days }, (_, n) => addDays(first, n)).flatMap((day) =>
    Array.from({ length: slotsIn(day) }, (_, slot) => ({ day, slot, wh })),
  );
}

function offer(change: Partial<Offer>): Offer {
  return { id: 'x', name: 'x', energy: { kind: 'flat', price: 0 }, discount: 0, power: { day: 0, night: 0 }, fee: 0, ...change };
}

function lines(...args: Parameters<typeof billFor>) {
  const outcome = billFor(...args);
  if (outcome.kind !== 'bill') throw new Error('no bill');
  return outcome.bill;
}

describe('a bill', () => {
  it('charges a flat price for every kWh', () => {
    const readings = everyHour('2026-11-02', 1, 500); // 12 kWh
    expect(lines(offer({ energy: { kind: 'flat', price: 150_000 } }), readings, NO_POWER, NO_CHARGES, NO_TAXES, NO_PRICES).energy).toBe(180);
  });

  it('charges each period its price: 8 peak, 8 mid and 8 low hours on a working day', () => {
    const energy = { kind: 'periods', prices: { peak: 200_000, mid: 100_000, low: 50_000 } } as const;
    expect(lines(offer({ energy }), everyHour('2026-11-02', 1, 1000), NO_POWER, NO_CHARGES, NO_TAXES, NO_PRICES).energy).toBe(280);
    expect(lines(offer({ energy }), everyHour('2026-11-07', 1, 1000), NO_POWER, NO_CHARGES, NO_TAXES, NO_PRICES).energy).toBe(120);
  });

  it('charges the 25 hours of the day the clocks go back, each at its price', () => {
    const readings = everyHour('2026-10-25', 1, 1000);
    const prices = new Map(readings.map(({ day, slot }) => [slotKey(day, slot), slot === 24 ? 1_000_000 : 10_000]));
    expect(lines(offer({ energy: { kind: 'hourly' } }), readings, NO_POWER, NO_CHARGES, NO_TAXES, prices).energy).toBe(124);
  });

  it('is refused, not made cheaper, when the price of an hour is missing', () => {
    const readings = everyHour('2026-11-02', 1, 1000);
    const prices = new Map(readings.slice(1).map(({ day, slot }) => [slotKey(day, slot), 1]));
    expect(billFor(offer({ energy: { kind: 'hourly' } }), readings, NO_POWER, NO_CHARGES, NO_TAXES, prices)).toEqual({ kind: 'missing-prices', hours: 1 });
  });

  it('charges twelve fees for a whole year, leap or not', () => {
    const yearly = offer({ fee: 2_000_000 });
    for (const [first, days] of [['2026-01-01', 365], ['2028-01-01', 366]] as const) {
      const { fee } = lines(yearly, everyHour(first, days, 0), NO_POWER, NO_CHARGES, NO_TAXES, NO_PRICES);
      expect(fee).toBe(2400);
    }
  });

  it('takes the discount off the energy and nothing else', () => {
    const readings = everyHour('2026-11-02', 1, 1000); // 24 kWh
    const discounted = offer({ energy: { kind: 'flat', price: 200_000 }, discount: 150_000, power: { day: 100_000, night: 0 } });
    const bill = lines(discounted, readings, { dayW: 1000, nightW: 0 }, NO_CHARGES, NO_TAXES, NO_PRICES);
    expect([bill.energy, bill.power]).toEqual([408, 10]);
  });

  it('adds up like the paper one: the electricity tax reaches the social bonus but not the meter, and VAT everything', () => {
    const readings = everyHour('2026-11-01', 30, 500); // 360 kWh
    const full = offer({ energy: { kind: 'flat', price: 150_000 }, discount: 100_000, power: { day: 100_000, night: 40_000 }, fee: 0 });
    const bill = lines(full, readings, { dayW: 4000, nightW: 4000 }, { socialBonus: 20_000, meter: 30_000 }, { electricity: 51_127, vat: 210_000 }, NO_PRICES);
    // 54,00 − 5,40 · 12,00 + 4,80 · 0,60 + 0,90 · 5,1127 % of 66,00 · 21 % of 70,27
    expect(bill).toEqual({ energy: 4860, power: 1680, fee: 0, charges: 150, electricityTax: 337, vat: 1476, total: 8503 });
  });
});

describe('what if the washing machine ran at three in the morning', () => {
  it('moves the energy without creating or losing any', () => {
    const readings = everyHour('2026-10-19', 14, 333);
    const moved = moveOutOfPeak(readings, 1000, 3);
    expect(totalWh(moved)).toBe(totalWh(readings));
    expect(moved.length).toBe(readings.length);
    const monday = moved.filter((reading) => reading.day === '2026-10-19');
    expect(monday[3]?.wh).toBe(1333);
    expect(monday.filter((_, hour) => (hour >= 10 && hour < 14) || (hour >= 18 && hour < 22)).reduce((sum, r) => sum + r.wh, 0)).toBe(8 * 333 - 1000);
  });

  it('never takes more than there was, nor touches a weekend', () => {
    const moved = moveOutOfPeak(everyHour('2026-11-06', 2, 100), 5000, 3);
    expect(Math.min(...moved.map((reading) => reading.wh))).toBe(0);
    expect(moved.find((reading) => reading.day === '2026-11-06' && reading.slot === 3)?.wh).toBe(900);
    expect(moved.filter((reading) => reading.day === '2026-11-07').every((reading) => reading.wh === 100)).toBe(true);
  });

  it('changes nothing if the hour chosen is a peak one too', () => {
    const readings = everyHour('2026-11-06', 1, 100);
    expect(moveOutOfPeak(readings, 500, 20)).toEqual(readings);
  });
});

it('notices the hours without a reading', () => {
  const readings = everyHour('2026-10-24', 3, 1);
  expect([missingHours(readings), missingHours(readings.toSpliced(30, 2)), missingHours([])]).toEqual([0, 2, 0]);
});

it('averages working days only', () => {
  const profile = workingDayProfile([...everyHour('2026-11-05', 2, 100), ...everyHour('2026-11-07', 2, 9999)]);
  expect(profile).toEqual(Array.from({ length: 24 }, () => 100));
});
