import type { Charges, Contract, Offer, Taxes } from './domain/bill.ts';
import { addDays, clockHour, isLowAllDay, slotsIn } from './domain/calendar.ts';
import type { Reading } from './domain/consumption.ts';

/* An invented home and invented offers: a starting point to replace with your own. */

const WORKING_DAY = [180, 150, 140, 140, 140, 160, 260, 420, 310, 220, 210, 230, 260, 480, 430, 290, 260, 300, 420, 620, 890, 940, 610, 320];
const REST_DAY = [220, 170, 150, 140, 140, 140, 170, 230, 340, 480, 560, 590, 640, 820, 760, 520, 430, 420, 480, 610, 830, 860, 580, 340];

export function exampleReadings(): Reading[] {
  const readings: Reading[] = [];
  for (let day = '2026-10-01'; day <= '2026-11-30'; day = addDays(day, 1)) {
    const usual = isLowAllDay(day) ? REST_DAY : WORKING_DAY;
    for (let slot = 0; slot < slotsIn(day); slot++) {
      const wobble = 85 + ((readings.length * 37) % 31); // always the same "randomness"
      readings.push({ day, slot, wh: Math.round(((usual[clockHour(day, slot)] ?? 0) * wobble) / 100) });
    }
  }
  return readings;
}

export const EXAMPLE_CONTRACT: Contract = { dayW: 4600, nightW: 4600 };
export const USUAL_CHARGES: Charges = { socialBonus: 24_688, meter: 26_630 };
export const USUAL_TAXES: Taxes = { electricity: 51_127, vat: 210_000 };

export function exampleOffers(names: { flat: string; periods: string; hourly: string }): Offer[] {
  const power = { day: 95_000, night: 25_000 };
  return [
    { id: 'flat', name: names.flat, energy: { kind: 'flat', price: 149_000 }, discount: 0, power, fee: 0 },
    { id: 'periods', name: names.periods, energy: { kind: 'periods', prices: { peak: 215_000, mid: 138_000, low: 96_000 } }, discount: 0, power, fee: 0 },
    { id: 'hourly', name: names.hourly, energy: { kind: 'hourly' }, discount: 0, power, fee: 0 },
  ];
}
