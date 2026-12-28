import { isDay, slotsIn } from '../domain/calendar.ts';
import { parseDecimal } from '../domain/amounts.ts';
import { type Reading, slotKey } from '../domain/consumption.ts';

export type CsvProblem =
  | { readonly kind: 'no-columns' }
  | { readonly kind: 'no-readings' }
  | { readonly kind: 'bad-line' | 'repeated' | 'no-such-hour'; readonly line: number };

export type CsvResult = { readonly readings: readonly Reading[] } | { readonly problem: CsvProblem };

const COLUMNS = {
  date: ['fecha', 'date'],
  hour: ['hora', 'time', 'hour'],
  // only names that say the unit: the same file in Wh would give a bill a thousand times bigger
  kwh: ['consumo_kwh', 'ae_kwh', 'consumptionkwh', 'consumption_kwh'],
};

/**
 * The hourly file of the Spanish distributors (`CUPS;Fecha;Hora;Consumo_kWh;…`) or of Datadis (`cups,fecha,hora,…` with
 * `01:00` for the first hour). Only date, hour and energy are read: the CUPS, which identifies a home, is dropped here.
 */
export function readConsumption(text: string): CsvResult {
  const lines = text.replace(/^\uFEFF/, '').split(/\r?\n/);
  const header = lines[0] ?? '';
  const separator = header.includes(';') ? ';' : header.includes('\t') ? '\t' : ',';
  const names = split(header, separator).map((name) => name.toLowerCase().replaceAll(' ', '_'));
  const find = (accepted: readonly string[]) => names.findIndex((name) => accepted.includes(name));
  const at = { date: find(COLUMNS.date), hour: find(COLUMNS.hour), kwh: find(COLUMNS.kwh) };
  if (Object.values(at).includes(-1)) return { problem: { kind: 'no-columns' } };

  const readings: Reading[] = [];
  const seen = new Set<string>();
  for (const [index, line] of lines.entries()) {
    if (index === 0 || line.trim() === '') continue;
    const cells = split(line, separator);
    while (cells.length > names.length && cells.at(-1) === '') cells.pop();
    // A cell too many is a decimal comma that has been taken for a separator: 0,123 would be read as 0.
    if (cells.length > names.length) return { problem: { kind: 'bad-line', line: index + 1 } };
    const day = readDay(cells[at.date] ?? '');
    const slot = readSlot(cells[at.hour] ?? '');
    const wh = parseDecimal(cells[at.kwh] ?? '', 3);
    if (day === null || slot === null || wh === null) return { problem: { kind: 'bad-line', line: index + 1 } };
    if (slot >= slotsIn(day)) {
      if (wh === 0) continue; // some files fill in 24 rows also on the day with 23 hours
      return { problem: { kind: 'no-such-hour', line: index + 1 } };
    }
    const key = slotKey(day, slot);
    if (seen.has(key)) return { problem: { kind: 'repeated', line: index + 1 } };
    seen.add(key);
    readings.push({ day, slot, wh });
  }
  return readings.length === 0 ? { problem: { kind: 'no-readings' } } : { readings };
}

/** A separator between quotes belongs to the cell. */
function split(line: string, separator: string): string[] {
  const cells = [''];
  let quoted = false;
  for (const char of line) {
    if (char === '"') quoted = !quoted;
    else if (char === separator && !quoted) cells.push('');
    else cells[cells.length - 1] += char;
  }
  return cells.map((cell) => cell.trim());
}

function readDay(text: string): string | null {
  const spanish = /^(\d{1,2})[/-](\d{1,2})[/-](\d{4})$/.exec(text);
  const day = spanish
    ? `${spanish[3]}-${spanish[2]?.padStart(2, '0')}-${spanish[1]?.padStart(2, '0')}`
    : text.replaceAll('/', '-');
  return isDay(day) ? day : null;
}

/** Hours are numbered from 1 and named by their end: `1` and `01:00` are both from midnight to one. */
function readSlot(text: string): number | null {
  const match = /^(\d{1,2})(?::00)?$/.exec(text);
  const hour = match ? Number(match[1]) : 0;
  return hour >= 1 && hour <= 25 ? hour - 1 : null;
}
