/*
 * Amounts are whole numbers, so adding thousands of hours loses nothing:
 *   energy  Wh
 *   price   micro-euros per kWh, or per kW and day, or per day or month
 *   money   nano-euros while adding (Wh × µ€/kWh = n€), cents once a line of the bill is closed
 * A year of a home is around 1e12 n€, far below the 9e15 a number can hold exactly.
 */

/** `"0,1234"` with 6 decimals is 123400. Null if it is not a plain, non-negative decimal number. */
export function parseDecimal(text: string, decimals: number): number | null {
  const match = /^(\d{1,9})(?:[.,](\d+))?$/.exec(text.trim());
  if (!match) return null;
  const fraction = (match[2] ?? '').padEnd(decimals + 1, '0');
  const whole = Number(`${match[1]}${fraction.slice(0, decimals)}`);
  return whole + (Number(fraction[decimals]) >= 5 ? 1 : 0);
}

export function showDecimal(value: number, decimals: number, separator: string): string {
  const digits = String(value).padStart(decimals + 1, '0');
  const fraction = digits.slice(digits.length - decimals).replace(/0+$/, '');
  return digits.slice(0, digits.length - decimals) + (fraction ? separator + fraction : '');
}

export function toCents(nanoEuros: number): number {
  return Math.round(nanoEuros / 10_000_000);
}
