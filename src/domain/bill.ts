import { toCents } from './amounts.ts';
import { type Day, daysInYear, type Period, periodOf } from './calendar.ts';
import { daysOf, type Reading, type SlotKey, slotKey } from './consumption.ts';

/** Prices in micro-euros per kWh. */
export type EnergyPrice =
  | { readonly kind: 'flat'; readonly price: number }
  | { readonly kind: 'periods'; readonly prices: Readonly<Record<Period, number>> }
  | { readonly kind: 'hourly' };

export interface Offer {
  readonly id: string;
  readonly name: string;
  readonly energy: EnergyPrice;
  /** Part of the energy that is taken off, in millionths: 15 % is 150000. */
  readonly discount: number;
  /** Micro-euros per kW and day, for the power contracted from 8 to 24 on working days and for the rest. */
  readonly power: { readonly day: number; readonly night: number };
  /** Micro-euros a month, for services that come with the offer. */
  readonly fee: number;
}

export interface Contract {
  readonly dayW: number;
  readonly nightW: number;
}

/** What every home pays whatever the offer, in micro-euros a day. */
export interface Charges {
  /** The share of the social bonus, which carries the electricity tax. */
  readonly socialBonus: number;
  readonly meter: number;
}

/** In millionths of the base: 21 % is 210000. */
export interface Taxes {
  readonly electricity: number;
  readonly vat: number;
}

/** Price of each hour, in micro-euros per kWh. */
export type HourlyPrices = ReadonlyMap<SlotKey, number>;

/** All in cents. The total is the sum of the lines, as on paper. */
export interface Bill {
  readonly energy: number;
  readonly power: number;
  readonly fee: number;
  readonly charges: number;
  readonly electricityTax: number;
  readonly vat: number;
  readonly total: number;
}

export type Outcome = { readonly kind: 'bill'; readonly bill: Bill } | { readonly kind: 'missing-prices'; readonly hours: number };

/** What the offer would have charged. Without the price of every hour there is no bill: a partial one would look cheap. */
export function billFor(offer: Offer, readings: readonly Reading[], contract: Contract, charges: Charges, taxes: Taxes, hourly: HourlyPrices): Outcome {
  let energyNano = 0;
  let missing = 0;
  for (const { day, slot, wh } of readings) {
    const price = priceOf(offer.energy, day, slot, hourly);
    if (price === undefined) missing++;
    else energyNano += wh * price;
  }
  if (missing > 0) return { kind: 'missing-prices', hours: missing };

  const days = daysOf(readings);
  const beforeDiscount = toCents(energyNano);
  const energy = beforeDiscount - share(beforeDiscount, offer.discount);
  const power = toCents(offer.power.day * contract.dayW * days.length) + toCents(offer.power.night * contract.nightW * days.length);
  const socialBonus = toCents(charges.socialBonus * 1000 * days.length);
  const meter = toCents(charges.meter * 1000 * days.length);
  const fee = toCents(perYear(offer.fee * 12 * 1000, days));
  const electricityTax = share(energy + power + socialBonus, taxes.electricity);
  const beforeVat = energy + power + fee + socialBonus + meter + electricityTax;
  const vat = share(beforeVat, taxes.vat);
  return { kind: 'bill', bill: { energy, power, fee, charges: socialBonus + meter, electricityTax, vat, total: beforeVat + vat } };
}

function priceOf(energy: EnergyPrice, day: Day, slot: number, hourly: HourlyPrices): number | undefined {
  switch (energy.kind) {
    case 'flat':
      return energy.price;
    case 'periods':
      return energy.prices[periodOf(day, slot)];
    case 'hourly':
      return hourly.get(slotKey(day, slot));
  }
}

/** The part of a yearly amount that belongs to these days, each counted by the length of its own year. */
function perYear(yearly: number, days: readonly Day[]): number {
  let sum = 0;
  for (const [year, ofYear] of Map.groupBy(days, (day) => Number(day.slice(0, 4)))) sum += (yearly / daysInYear(year)) * ofYear.length;
  return sum;
}

function share(cents: number, millionths: number): number {
  return Math.round((cents * millionths) / 1_000_000);
}
